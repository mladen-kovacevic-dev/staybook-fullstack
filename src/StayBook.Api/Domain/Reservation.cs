namespace StayBook.Api.Domain;

public sealed class Reservation
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid AccommodationId { get; set; }

    public Accommodation? Accommodation { get; set; }

    public Guid GuestId { get; set; }

    public User? Guest { get; set; }

    public DateOnly CheckIn { get; set; }

    public DateOnly CheckOut { get; set; }

    public int GuestCount { get; set; }

    public decimal TotalPrice { get; set; }

    public ReservationStatus Status { get; set; } = ReservationStatus.Created;

    public bool IsDeleted { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
