using StayBook.Api.Contracts;
using StayBook.Api.Domain;

namespace StayBook.Api.Endpoints;

public static class Mapping
{
    public static UserDto ToDto(this User user)
    {
        return new UserDto(user.Id, user.Username, user.FirstName, user.LastName, user.Email, user.BirthDate, user.Gender, user.Role, user.CreatedAt);
    }

    public static AccommodationDto ToDto(this Accommodation item)
    {
        var approvedReviews = item.Reviews.Where(review => !review.IsDeleted && review.Status == ReviewStatus.Approved).ToList();
        var average = approvedReviews.Count == 0 ? 0 : approvedReviews.Average(review => review.Rating);
        var hostName = item.Host is null ? "Unknown host" : $"{item.Host.FirstName} {item.Host.LastName}";

        return new AccommodationDto(
            item.Id,
            item.HostId,
            hostName,
            item.Name,
            item.Type,
            item.Description,
            item.Address,
            item.City,
            item.PricePerNight,
            item.MaxGuests,
            item.ImageUrl,
            item.DatePosted,
            item.IsAvailable,
            Math.Round(average, 1),
            approvedReviews.Count);
    }

    public static ReservationDto ToDto(this Reservation item)
    {
        var accommodation = item.Accommodation;
        var guest = item.Guest;

        return new ReservationDto(
            item.Id,
            item.AccommodationId,
            accommodation?.Name ?? "Deleted property",
            accommodation?.City ?? "-",
            accommodation?.ImageUrl ?? "",
            item.GuestId,
            guest is null ? "Deleted guest" : $"{guest.FirstName} {guest.LastName}",
            item.CheckIn,
            item.CheckOut,
            item.GuestCount,
            item.TotalPrice,
            item.Status,
            item.CreatedAt);
    }

    public static ReviewDto ToDto(this Review item)
    {
        return new ReviewDto(
            item.Id,
            item.AccommodationId,
            item.Accommodation?.Name ?? "Deleted property",
            item.ReviewerId,
            item.Reviewer is null ? "Deleted guest" : $"{item.Reviewer.FirstName} {item.Reviewer.LastName}",
            item.Title,
            item.Content,
            item.Rating,
            item.ImageUrl,
            item.Status,
            item.CreatedAt);
    }
}
