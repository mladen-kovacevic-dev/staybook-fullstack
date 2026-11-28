using Microsoft.EntityFrameworkCore;
using StayBook.Api.Domain;
using StayBook.Api.Security;

namespace StayBook.Api.Data;

public static class SeedData
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<StayBookDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

        await db.Database.EnsureCreatedAsync();

        if (await db.Users.AnyAsync())
        {
            return;
        }

        var admin = User("admin", "Ana", "Admin", "admin@staybook.local", new DateOnly(1990, 1, 1), "Female", UserRole.Admin, hasher);
        var guest = User("gost", "Marko", "Markovic", "gost@staybook.local", new DateOnly(1998, 4, 15), "Male", UserRole.Guest, hasher);
        var guestTwo = User("jovana", "Jovana", "Jovic", "jovana@staybook.local", new DateOnly(1997, 9, 22), "Female", UserRole.Guest, hasher);
        var host = User("domacin", "Nikola", "Nikolic", "domacin@staybook.local", new DateOnly(1988, 7, 7), "Male", UserRole.Host, hasher);
        var hostTwo = User("milica", "Milica", "Milic", "milica@staybook.local", new DateOnly(1985, 2, 11), "Female", UserRole.Host, hasher);

        var a1 = Accommodation(host, "Astra Bay Suites", AccommodationType.Hotel, "Novi Sad", "Kej Oslobodjenja 12", 138, 3, "/assets/properties/astra-bay.jpg",
            "Boutique hotel with river views, wellness access, dedicated work lounge and late check-in.");
        var a2 = Accommodation(host, "Panorama Loft", AccommodationType.Apartment, "Novi Sad", "Bulevar Evrope 44", 96, 4, "/assets/properties/panorama-loft.jpg",
            "Bright design apartment with terrace, fully equipped kitchen, fast Wi-Fi and skyline view.");
        var a3 = Accommodation(hostTwo, "Nomad Yard Hostel", AccommodationType.Hostel, "Belgrade", "Branka Radicevica 9", 34, 8, "/assets/properties/nomad-yard.jpg",
            "Social hostel with quiet pods, shared kitchen, coworking corners and secure bike storage.");
        var a4 = Accommodation(hostTwo, "Pinecrest Villa", AccommodationType.Villa, "Zlatibor", "Zlatiborska 3", 184, 6, "/assets/properties/pinecrest-villa.jpg",
            "Private mountain villa with sauna, fireplace, large dining space and pine forest terrace.");
        var a5 = Accommodation(host, "Riverline Cabin", AccommodationType.Cabin, "Tara", "Mitrovac 18", 122, 5, "/assets/properties/riverline-cabin.jpg",
            "Quiet cabin close to hiking trails, made for remote work weeks and slow weekends.");

        var reservations = new[]
        {
            Reservation(a1, guest, new DateOnly(2026, 6, 15), new DateOnly(2026, 6, 18), 2, ReservationStatus.Created),
            Reservation(a2, guest, new DateOnly(2026, 5, 1), new DateOnly(2026, 5, 4), 2, ReservationStatus.Finished),
            Reservation(a3, guestTwo, new DateOnly(2026, 6, 20), new DateOnly(2026, 6, 22), 1, ReservationStatus.Approved),
            Reservation(a4, guestTwo, new DateOnly(2026, 4, 10), new DateOnly(2026, 4, 14), 4, ReservationStatus.Finished)
        };

        var reviews = new[]
        {
            Review(a2, guest, "Spotless and smart", "The loft was calm, beautifully organized and close to everything we needed.", 5, ReviewStatus.Approved),
            Review(a4, guestTwo, "Premium mountain stay", "Fireplace, sauna and the terrace made this feel far above a typical booking app listing.", 5, ReviewStatus.Approved),
            Review(a1, guestTwo, "Waiting for approval", "Great location and smooth check-in. This review is intentionally pending for the admin flow.", 4, ReviewStatus.Created)
        };

        db.Users.AddRange(admin, guest, guestTwo, host, hostTwo);
        db.Accommodations.AddRange(a1, a2, a3, a4, a5);
        db.Reservations.AddRange(reservations);
        db.Reviews.AddRange(reviews);
        await db.SaveChangesAsync();
    }

    private static User User(string username, string firstName, string lastName, string email, DateOnly birthDate, string gender, UserRole role, IPasswordHasher hasher)
    {
        return new User
        {
            Username = username,
            PasswordHash = hasher.Hash(role switch
            {
                UserRole.Admin => "admin123",
                UserRole.Host => "domacin123",
                _ => "gost123"
            }),
            FirstName = firstName,
            LastName = lastName,
            Email = email,
            BirthDate = birthDate,
            Gender = gender,
            Role = role
        };
    }

    private static Accommodation Accommodation(User host, string name, AccommodationType type, string city, string address, decimal price, int guests, string imageUrl, string description)
    {
        return new Accommodation
        {
            Host = host,
            HostId = host.Id,
            Name = name,
            Type = type,
            Description = description,
            Address = address,
            City = city,
            PricePerNight = price,
            MaxGuests = guests,
            ImageUrl = imageUrl,
            DatePosted = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-Random.Shared.Next(7, 35))),
            IsAvailable = true
        };
    }

    private static Reservation Reservation(Accommodation accommodation, User guest, DateOnly checkIn, DateOnly checkOut, int guestCount, ReservationStatus status)
    {
        return new Reservation
        {
            Accommodation = accommodation,
            AccommodationId = accommodation.Id,
            Guest = guest,
            GuestId = guest.Id,
            CheckIn = checkIn,
            CheckOut = checkOut,
            GuestCount = guestCount,
            TotalPrice = (checkOut.DayNumber - checkIn.DayNumber) * accommodation.PricePerNight,
            Status = status
        };
    }

    private static Review Review(Accommodation accommodation, User guest, string title, string content, int rating, ReviewStatus status)
    {
        return new Review
        {
            Accommodation = accommodation,
            AccommodationId = accommodation.Id,
            Reviewer = guest,
            ReviewerId = guest.Id,
            Title = title,
            Content = content,
            Rating = rating,
            Status = status
        };
    }
}
