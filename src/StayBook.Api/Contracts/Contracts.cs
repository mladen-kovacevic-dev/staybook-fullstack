using StayBook.Api.Domain;

namespace StayBook.Api.Contracts;

public sealed record LoginRequest(string Username, string Password);

public sealed record RegisterRequest(
    string Username,
    string Password,
    string FirstName,
    string LastName,
    string Email,
    DateOnly BirthDate,
    string Gender);

public sealed record AuthResponse(string Token, UserDto User);

public sealed record UserDto(
    Guid Id,
    string Username,
    string FirstName,
    string LastName,
    string Email,
    DateOnly BirthDate,
    string Gender,
    UserRole Role,
    DateTimeOffset CreatedAt);

public sealed record UpdateProfileRequest(
    string FirstName,
    string LastName,
    string Email,
    DateOnly BirthDate,
    string Gender,
    string? NewPassword);

public sealed record AccommodationDto(
    Guid Id,
    Guid HostId,
    string HostName,
    string Name,
    AccommodationType Type,
    string Description,
    string Address,
    string City,
    decimal PricePerNight,
    int MaxGuests,
    string ImageUrl,
    DateOnly DatePosted,
    bool IsAvailable,
    double AverageRating,
    int ReviewCount);

public sealed record AccommodationRequest(
    string Name,
    AccommodationType Type,
    string Description,
    string Address,
    string City,
    decimal PricePerNight,
    int MaxGuests,
    string ImageUrl,
    bool IsAvailable);

public sealed record ReservationDto(
    Guid Id,
    Guid AccommodationId,
    string AccommodationName,
    string AccommodationCity,
    string AccommodationImageUrl,
    Guid GuestId,
    string GuestName,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int GuestCount,
    decimal TotalPrice,
    ReservationStatus Status,
    DateTimeOffset CreatedAt);

public sealed record ReservationRequest(Guid AccommodationId, DateOnly CheckIn, DateOnly CheckOut, int GuestCount);

public sealed record UpdateReservationStatusRequest(ReservationStatus Status);

public sealed record ReviewDto(
    Guid Id,
    Guid AccommodationId,
    string AccommodationName,
    Guid ReviewerId,
    string ReviewerName,
    string Title,
    string Content,
    int Rating,
    string? ImageUrl,
    ReviewStatus Status,
    DateTimeOffset CreatedAt);

public sealed record ReviewRequest(Guid AccommodationId, string Title, string Content, int Rating, string? ImageUrl);

public sealed record ModerateReviewRequest(ReviewStatus Status);

public sealed record DashboardDto(
    int Users,
    int Accommodations,
    int Reservations,
    int PendingReviews,
    decimal Revenue,
    IReadOnlyList<CityMetricDto> TopCities,
    IReadOnlyList<ReservationDto> RecentReservations);

public sealed record CityMetricDto(string City, int Properties, decimal AveragePrice, double AverageRating);

public sealed record ProblemDto(string Message);
