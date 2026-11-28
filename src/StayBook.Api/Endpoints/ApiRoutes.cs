using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StayBook.Api.Contracts;
using StayBook.Api.Data;
using StayBook.Api.Domain;
using StayBook.Api.Security;

namespace StayBook.Api.Endpoints;

public static class ApiRoutes
{
    public static RouteGroupBuilder MapStayBookApi(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api");
        api.MapAuth();
        api.MapCatalog();
        api.MapAccount();
        api.MapGuest();
        api.MapHost();
        api.MapAdmin();
        return api;
    }

    private static void MapAuth(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/auth").WithTags("Auth");

        group.MapPost("/login", async (LoginRequest request, StayBookDbContext db, IPasswordHasher hasher, ITokenService tokens) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(item => !item.IsDeleted && item.Username == request.Username);
            if (user is null || !hasher.Verify(request.Password, user.PasswordHash))
            {
                return Results.BadRequest(new ProblemDto("Invalid username or password."));
            }

            return Results.Ok(new AuthResponse(tokens.Create(user), user.ToDto()));
        });

        group.MapPost("/register", async (RegisterRequest request, StayBookDbContext db, IPasswordHasher hasher, ITokenService tokens) =>
        {
            if (await db.Users.AnyAsync(user => user.Username == request.Username || user.Email == request.Email))
            {
                return Results.BadRequest(new ProblemDto("Username or email already exists."));
            }

            var user = new User
            {
                Username = request.Username.Trim(),
                PasswordHash = hasher.Hash(request.Password),
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = request.Email.Trim(),
                BirthDate = request.BirthDate,
                Gender = request.Gender.Trim(),
                Role = UserRole.Guest
            };

            db.Users.Add(user);
            await db.SaveChangesAsync();
            return Results.Created($"/api/users/{user.Id}", new AuthResponse(tokens.Create(user), user.ToDto()));
        });
    }

    private static void MapCatalog(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/catalog").WithTags("Catalog");

        group.MapGet("/accommodations", async (
            StayBookDbContext db,
            [FromQuery] string? search,
            [FromQuery] string? city,
            [FromQuery] AccommodationType? type,
            [FromQuery] decimal? minPrice,
            [FromQuery] decimal? maxPrice,
            [FromQuery] string? sort) =>
        {
            var query = db.Accommodations
                .Include(item => item.Host)
                .Include(item => item.Reviews)
                .Where(item => !item.IsDeleted && item.IsAvailable)
                .AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(item => item.Name.Contains(search) || item.Description.Contains(search));
            }

            if (!string.IsNullOrWhiteSpace(city))
            {
                query = query.Where(item => item.City.Contains(city));
            }

            if (type is not null)
            {
                query = query.Where(item => item.Type == type);
            }

            if (minPrice is not null)
            {
                query = query.Where(item => item.PricePerNight >= minPrice);
            }

            if (maxPrice is not null)
            {
                query = query.Where(item => item.PricePerNight <= maxPrice);
            }

            var items = sort switch
            {
                "priceAsc" => await query.OrderBy(item => item.PricePerNight).ToListAsync(),
                "priceDesc" => await query.OrderByDescending(item => item.PricePerNight).ToListAsync(),
                "dateAsc" => (await query.ToListAsync()).OrderBy(item => item.DatePosted).ToList(),
                "dateDesc" => (await query.ToListAsync()).OrderByDescending(item => item.DatePosted).ToList(),
                "ratingDesc" => await query.OrderByDescending(item => item.Reviews.Where(review => review.Status == ReviewStatus.Approved).Average(review => (double?)review.Rating) ?? 0).ToListAsync(),
                _ => await query.OrderBy(item => item.Name).ToListAsync()
            };

            return Results.Ok(items.Select(item => item.ToDto()));
        });

        group.MapGet("/accommodations/{id:guid}", async (Guid id, StayBookDbContext db) =>
        {
            var item = await db.Accommodations
                .Include(item => item.Host)
                .Include(item => item.Reviews.Where(review => !review.IsDeleted && review.Status == ReviewStatus.Approved))
                .ThenInclude(review => review.Reviewer)
                .FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id);

            return item is null
                ? Results.NotFound(new ProblemDto("Accommodation not found."))
                : Results.Ok(new { accommodation = item.ToDto(), reviews = item.Reviews.Select(review => review.ToDto()) });
        });
    }

    private static void MapAccount(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/me").RequireAuthorization().WithTags("Me");

        group.MapGet("/", async (ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var user = await db.Users.FirstAsync(user => user.Id == principal.UserId());
            return Results.Ok(user.ToDto());
        });

        group.MapPut("/", async (UpdateProfileRequest request, ClaimsPrincipal principal, StayBookDbContext db, IPasswordHasher hasher) =>
        {
            var user = await db.Users.FirstAsync(user => user.Id == principal.UserId());
            user.FirstName = request.FirstName.Trim();
            user.LastName = request.LastName.Trim();
            user.Email = request.Email.Trim();
            user.BirthDate = request.BirthDate;
            user.Gender = request.Gender.Trim();
            if (!string.IsNullOrWhiteSpace(request.NewPassword))
            {
                user.PasswordHash = hasher.Hash(request.NewPassword);
            }

            await db.SaveChangesAsync();
            return Results.Ok(user.ToDto());
        });
    }

    private static void MapGuest(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/guest").RequireAuthorization("GuestOnly").WithTags("Guest");

        group.MapGet("/reservations", async (ClaimsPrincipal principal, StayBookDbContext db, [FromQuery] ReservationStatus? status) =>
        {
            var userId = principal.UserId();
            var query = db.Reservations
                .Include(item => item.Accommodation)
                .Include(item => item.Guest)
                .Where(item => !item.IsDeleted && item.GuestId == userId);

            if (status is not null)
            {
                query = query.Where(item => item.Status == status);
            }

            var items = await query.OrderByDescending(item => item.CheckIn).ToListAsync();
            return Results.Ok(items.Select(item => item.ToDto()));
        });

        group.MapPost("/reservations", async (ReservationRequest request, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var accommodation = await db.Accommodations.FirstOrDefaultAsync(item => !item.IsDeleted && item.IsAvailable && item.Id == request.AccommodationId);
            if (accommodation is null)
            {
                return Results.NotFound(new ProblemDto("Accommodation not found or unavailable."));
            }

            var validation = ValidateReservation(request, accommodation);
            if (validation is not null)
            {
                return Results.BadRequest(validation);
            }

            if (await HasApprovedOverlap(db, request.AccommodationId, request.CheckIn, request.CheckOut))
            {
                return Results.Conflict(new ProblemDto("Selected dates overlap with an approved reservation."));
            }

            var reservation = new Reservation
            {
                AccommodationId = accommodation.Id,
                GuestId = principal.UserId(),
                CheckIn = request.CheckIn,
                CheckOut = request.CheckOut,
                GuestCount = request.GuestCount,
                TotalPrice = (request.CheckOut.DayNumber - request.CheckIn.DayNumber) * accommodation.PricePerNight,
                Status = ReservationStatus.Created
            };

            db.Reservations.Add(reservation);
            await db.SaveChangesAsync();

            reservation.Accommodation = accommodation;
            reservation.Guest = await db.Users.FirstAsync(user => user.Id == reservation.GuestId);
            return Results.Created($"/api/guest/reservations/{reservation.Id}", reservation.ToDto());
        });

        group.MapPost("/reservations/{id:guid}/cancel", async (Guid id, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var reservation = await db.Reservations.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id && item.GuestId == principal.UserId());
            if (reservation is null)
            {
                return Results.NotFound(new ProblemDto("Reservation not found."));
            }

            var validation = CanCancel(reservation);
            if (validation is not null)
            {
                return Results.BadRequest(validation);
            }

            reservation.Status = ReservationStatus.Cancelled;
            await db.SaveChangesAsync();
            return Results.Ok(reservation.ToDto());
        });

        group.MapGet("/reviews", async (ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var userId = principal.UserId();
            var reviews = await db.Reviews
                .Include(item => item.Accommodation)
                .Include(item => item.Reviewer)
                .Where(item => !item.IsDeleted && item.ReviewerId == userId)
                .ToListAsync();

            return Results.Ok(reviews.OrderByDescending(item => item.CreatedAt).Select(item => item.ToDto()));
        });

        group.MapPost("/reviews", async (ReviewRequest request, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var userId = principal.UserId();
            var canReview = await db.Reservations.AnyAsync(item =>
                !item.IsDeleted &&
                item.GuestId == userId &&
                item.AccommodationId == request.AccommodationId &&
                item.Status == ReservationStatus.Finished);

            if (!canReview)
            {
                return Results.BadRequest(new ProblemDto("You can review only properties from finished reservations."));
            }

            if (request.Rating is < 1 or > 5)
            {
                return Results.BadRequest(new ProblemDto("Rating must be between 1 and 5."));
            }

            var review = new Review
            {
                AccommodationId = request.AccommodationId,
                ReviewerId = userId,
                Title = request.Title.Trim(),
                Content = request.Content.Trim(),
                Rating = request.Rating,
                ImageUrl = request.ImageUrl,
                Status = ReviewStatus.Created
            };

            db.Reviews.Add(review);
            await db.SaveChangesAsync();
            return Results.Created($"/api/guest/reviews/{review.Id}", review.ToDto());
        });

        group.MapPut("/reviews/{id:guid}", async (Guid id, ReviewRequest request, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var review = await db.Reviews.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id && item.ReviewerId == principal.UserId());
            if (review is null)
            {
                return Results.NotFound(new ProblemDto("Review not found."));
            }

            review.Title = request.Title.Trim();
            review.Content = request.Content.Trim();
            review.Rating = request.Rating;
            review.ImageUrl = request.ImageUrl;
            review.Status = ReviewStatus.Created;
            await db.SaveChangesAsync();
            return Results.Ok(review.ToDto());
        });

        group.MapDelete("/reviews/{id:guid}", async (Guid id, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var review = await db.Reviews.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id && item.ReviewerId == principal.UserId());
            if (review is null)
            {
                return Results.NotFound(new ProblemDto("Review not found."));
            }

            review.IsDeleted = true;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static void MapHost(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/host").RequireAuthorization("HostOnly").WithTags("Host");

        group.MapGet("/accommodations", async (ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var userId = principal.UserId();
            var items = await db.Accommodations
                .Include(item => item.Host)
                .Include(item => item.Reviews)
                .Where(item => !item.IsDeleted && item.HostId == userId)
                .OrderBy(item => item.Name)
                .ToListAsync();

            return Results.Ok(items.Select(item => item.ToDto()));
        });

        group.MapPost("/accommodations", async (AccommodationRequest request, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var validation = ValidateAccommodation(request);
            if (validation is not null)
            {
                return Results.BadRequest(validation);
            }

            var accommodation = new Accommodation
            {
                HostId = principal.UserId(),
                Name = request.Name.Trim(),
                Type = request.Type,
                Description = request.Description.Trim(),
                Address = request.Address.Trim(),
                City = request.City.Trim(),
                PricePerNight = request.PricePerNight,
                MaxGuests = request.MaxGuests,
                ImageUrl = request.ImageUrl.Trim(),
                IsAvailable = request.IsAvailable
            };

            db.Accommodations.Add(accommodation);
            await db.SaveChangesAsync();
            return Results.Created($"/api/catalog/accommodations/{accommodation.Id}", accommodation.ToDto());
        });

        group.MapPut("/accommodations/{id:guid}", async (Guid id, AccommodationRequest request, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var accommodation = await db.Accommodations.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id && item.HostId == principal.UserId());
            if (accommodation is null)
            {
                return Results.NotFound(new ProblemDto("Accommodation not found."));
            }

            var validation = ValidateAccommodation(request);
            if (validation is not null)
            {
                return Results.BadRequest(validation);
            }

            ApplyAccommodation(request, accommodation);
            await db.SaveChangesAsync();
            return Results.Ok(accommodation.ToDto());
        });

        group.MapDelete("/accommodations/{id:guid}", async (Guid id, ClaimsPrincipal principal, StayBookDbContext db) =>
        {
            var accommodation = await db.Accommodations.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id && item.HostId == principal.UserId());
            if (accommodation is null)
            {
                return Results.NotFound(new ProblemDto("Accommodation not found."));
            }

            var hasActive = await db.Reservations.AnyAsync(item => !item.IsDeleted && item.AccommodationId == id && (item.Status == ReservationStatus.Created || item.Status == ReservationStatus.Approved));
            if (hasActive)
            {
                return Results.Conflict(new ProblemDto("Properties with active reservations cannot be deleted."));
            }

            accommodation.IsDeleted = true;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static void MapAdmin(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/admin").RequireAuthorization("AdminOnly").WithTags("Admin");

        group.MapGet("/dashboard", async (StayBookDbContext db) =>
        {
            var accommodations = await db.Accommodations.Include(item => item.Reviews).Where(item => !item.IsDeleted).ToListAsync();
            var reservations = (await db.Reservations.Include(item => item.Accommodation).Include(item => item.Guest).Where(item => !item.IsDeleted).ToListAsync())
                .OrderByDescending(item => item.CreatedAt)
                .ToList();

            var cities = accommodations
                .GroupBy(item => item.City)
                .Select(group => new CityMetricDto(
                    group.Key,
                    group.Count(),
                    Math.Round(group.Average(item => item.PricePerNight), 0),
                    Math.Round(group.SelectMany(item => item.Reviews).Where(review => review.Status == ReviewStatus.Approved).DefaultIfEmpty().Average(review => review?.Rating ?? 0), 1)))
                .OrderByDescending(item => item.Properties)
                .Take(5)
                .ToList();

            var dashboard = new DashboardDto(
                await db.Users.CountAsync(item => !item.IsDeleted),
                accommodations.Count,
                reservations.Count,
                await db.Reviews.CountAsync(item => !item.IsDeleted && item.Status == ReviewStatus.Created),
                reservations.Where(item => item.Status is ReservationStatus.Approved or ReservationStatus.Finished).Sum(item => item.TotalPrice),
                cities,
                reservations.Take(6).Select(item => item.ToDto()).ToList());

            return Results.Ok(dashboard);
        });

        group.MapGet("/users", async (StayBookDbContext db, [FromQuery] string? search, [FromQuery] UserRole? role) =>
        {
            var query = db.Users.Where(user => !user.IsDeleted && user.Role != UserRole.Admin);
            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(user => user.FirstName.Contains(search) || user.LastName.Contains(search) || user.Username.Contains(search));
            }

            if (role is not null)
            {
                query = query.Where(user => user.Role == role);
            }

            var users = await query.OrderBy(user => user.FirstName).ThenBy(user => user.LastName).ToListAsync();
            return Results.Ok(users.Select(user => user.ToDto()));
        });

        group.MapPost("/hosts", async (RegisterRequest request, StayBookDbContext db, IPasswordHasher hasher) =>
        {
            if (await db.Users.AnyAsync(user => user.Username == request.Username || user.Email == request.Email))
            {
                return Results.BadRequest(new ProblemDto("Username or email already exists."));
            }

            var user = new User
            {
                Username = request.Username.Trim(),
                PasswordHash = hasher.Hash(request.Password),
                FirstName = request.FirstName.Trim(),
                LastName = request.LastName.Trim(),
                Email = request.Email.Trim(),
                BirthDate = request.BirthDate,
                Gender = request.Gender.Trim(),
                Role = UserRole.Host
            };

            db.Users.Add(user);
            await db.SaveChangesAsync();
            return Results.Created($"/api/admin/users/{user.Id}", user.ToDto());
        });

        group.MapPut("/users/{id:guid}", async (Guid id, UpdateProfileRequest request, StayBookDbContext db, IPasswordHasher hasher) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(user => !user.IsDeleted && user.Id == id && user.Role != UserRole.Admin);
            if (user is null)
            {
                return Results.NotFound(new ProblemDto("User not found."));
            }

            user.FirstName = request.FirstName.Trim();
            user.LastName = request.LastName.Trim();
            user.Email = request.Email.Trim();
            user.BirthDate = request.BirthDate;
            user.Gender = request.Gender.Trim();
            if (!string.IsNullOrWhiteSpace(request.NewPassword))
            {
                user.PasswordHash = hasher.Hash(request.NewPassword);
            }

            await db.SaveChangesAsync();
            return Results.Ok(user.ToDto());
        });

        group.MapDelete("/users/{id:guid}", async (Guid id, StayBookDbContext db) =>
        {
            var user = await db.Users.FirstOrDefaultAsync(user => !user.IsDeleted && user.Id == id && user.Role != UserRole.Admin);
            if (user is null)
            {
                return Results.NotFound(new ProblemDto("User not found."));
            }

            user.IsDeleted = true;
            if (user.Role == UserRole.Guest)
            {
                var active = await db.Reservations.Where(item => item.GuestId == user.Id && (item.Status == ReservationStatus.Created || item.Status == ReservationStatus.Approved)).ToListAsync();
                foreach (var reservation in active)
                {
                    reservation.Status = ReservationStatus.Cancelled;
                }
            }

            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        group.MapGet("/accommodations", async (StayBookDbContext db) =>
        {
            var items = await db.Accommodations.Include(item => item.Host).Include(item => item.Reviews).Where(item => !item.IsDeleted).OrderBy(item => item.Name).ToListAsync();
            return Results.Ok(items.Select(item => item.ToDto()));
        });

        group.MapPut("/accommodations/{id:guid}", async (Guid id, AccommodationRequest request, StayBookDbContext db) =>
        {
            var accommodation = await db.Accommodations.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id);
            if (accommodation is null)
            {
                return Results.NotFound(new ProblemDto("Accommodation not found."));
            }

            var validation = ValidateAccommodation(request);
            if (validation is not null)
            {
                return Results.BadRequest(validation);
            }

            ApplyAccommodation(request, accommodation);
            await db.SaveChangesAsync();
            return Results.Ok(accommodation.ToDto());
        });

        group.MapDelete("/accommodations/{id:guid}", async (Guid id, StayBookDbContext db) =>
        {
            var accommodation = await db.Accommodations.FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id);
            if (accommodation is null)
            {
                return Results.NotFound(new ProblemDto("Accommodation not found."));
            }

            var hasActive = await db.Reservations.AnyAsync(item => !item.IsDeleted && item.AccommodationId == id && (item.Status == ReservationStatus.Created || item.Status == ReservationStatus.Approved));
            if (hasActive)
            {
                return Results.Conflict(new ProblemDto("Properties with active reservations cannot be deleted."));
            }

            accommodation.IsDeleted = true;
            await db.SaveChangesAsync();
            return Results.NoContent();
        });

        group.MapGet("/reservations", async (StayBookDbContext db) =>
        {
            var items = (await db.Reservations.Include(item => item.Accommodation).Include(item => item.Guest).Where(item => !item.IsDeleted).ToListAsync())
                .OrderByDescending(item => item.CreatedAt)
                .ToList();
            return Results.Ok(items.Select(item => item.ToDto()));
        });

        group.MapPut("/reservations/{id:guid}/status", async (Guid id, UpdateReservationStatusRequest request, StayBookDbContext db) =>
        {
            var reservation = await db.Reservations.Include(item => item.Accommodation).Include(item => item.Guest).FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id);
            if (reservation is null)
            {
                return Results.NotFound(new ProblemDto("Reservation not found."));
            }

            if (request.Status == ReservationStatus.Cancelled)
            {
                var validation = CanCancel(reservation);
                if (validation is not null)
                {
                    return Results.BadRequest(validation);
                }
            }

            if (request.Status == ReservationStatus.Approved && await HasApprovedOverlap(db, reservation.AccommodationId, reservation.CheckIn, reservation.CheckOut, reservation.Id))
            {
                return Results.Conflict(new ProblemDto("Selected dates overlap with another approved reservation."));
            }

            reservation.Status = request.Status;
            await db.SaveChangesAsync();
            return Results.Ok(reservation.ToDto());
        });

        group.MapGet("/reviews", async (StayBookDbContext db) =>
        {
            var reviews = (await db.Reviews.Include(item => item.Accommodation).Include(item => item.Reviewer).Where(item => !item.IsDeleted).ToListAsync())
                .OrderByDescending(item => item.CreatedAt)
                .ToList();
            return Results.Ok(reviews.Select(item => item.ToDto()));
        });

        group.MapPut("/reviews/{id:guid}/moderate", async (Guid id, ModerateReviewRequest request, StayBookDbContext db) =>
        {
            if (request.Status is not (ReviewStatus.Approved or ReviewStatus.Rejected))
            {
                return Results.BadRequest(new ProblemDto("Review can only be approved or rejected."));
            }

            var review = await db.Reviews.Include(item => item.Accommodation).Include(item => item.Reviewer).FirstOrDefaultAsync(item => !item.IsDeleted && item.Id == id);
            if (review is null)
            {
                return Results.NotFound(new ProblemDto("Review not found."));
            }

            review.Status = request.Status;
            await db.SaveChangesAsync();
            return Results.Ok(review.ToDto());
        });
    }

    private static ProblemDto? ValidateAccommodation(AccommodationRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name) || string.IsNullOrWhiteSpace(request.City) || string.IsNullOrWhiteSpace(request.ImageUrl))
        {
            return new ProblemDto("Name, city and image are required.");
        }

        if (request.PricePerNight <= 0 || request.MaxGuests <= 0)
        {
            return new ProblemDto("Price and max guests must be positive.");
        }

        return null;
    }

    private static ProblemDto? ValidateReservation(ReservationRequest request, Accommodation accommodation)
    {
        if (request.CheckOut <= request.CheckIn)
        {
            return new ProblemDto("Check-out must be after check-in.");
        }

        if (request.GuestCount <= 0 || request.GuestCount > accommodation.MaxGuests)
        {
            return new ProblemDto("Guest count exceeds property capacity.");
        }

        return null;
    }

    private static ProblemDto? CanCancel(Reservation reservation)
    {
        if (reservation.Status is not (ReservationStatus.Created or ReservationStatus.Approved))
        {
            return new ProblemDto("Only created and approved reservations can be cancelled.");
        }

        if (DateTimeOffset.UtcNow > reservation.CheckIn.ToDateTime(TimeOnly.MinValue).AddHours(-24))
        {
            return new ProblemDto("Reservation can be cancelled at least 24h before check-in.");
        }

        return null;
    }

    private static Task<bool> HasApprovedOverlap(StayBookDbContext db, Guid accommodationId, DateOnly checkIn, DateOnly checkOut, Guid? ignoredId = null)
    {
        return db.Reservations.AnyAsync(item =>
            !item.IsDeleted &&
            item.AccommodationId == accommodationId &&
            item.Id != ignoredId &&
            item.Status == ReservationStatus.Approved &&
            checkIn < item.CheckOut &&
            checkOut > item.CheckIn);
    }

    private static void ApplyAccommodation(AccommodationRequest request, Accommodation accommodation)
    {
        accommodation.Name = request.Name.Trim();
        accommodation.Type = request.Type;
        accommodation.Description = request.Description.Trim();
        accommodation.Address = request.Address.Trim();
        accommodation.City = request.City.Trim();
        accommodation.PricePerNight = request.PricePerNight;
        accommodation.MaxGuests = request.MaxGuests;
        accommodation.ImageUrl = request.ImageUrl.Trim();
        accommodation.IsAvailable = request.IsAvailable;
    }
}
