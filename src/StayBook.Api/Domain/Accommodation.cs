using System.ComponentModel.DataAnnotations;

namespace StayBook.Api.Domain;

public sealed class Accommodation
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid HostId { get; set; }

    public User? Host { get; set; }

    [MaxLength(120)]
    public required string Name { get; set; }

    public AccommodationType Type { get; set; }

    [MaxLength(900)]
    public required string Description { get; set; }

    [MaxLength(160)]
    public required string Address { get; set; }

    [MaxLength(80)]
    public required string City { get; set; }

    public decimal PricePerNight { get; set; }

    public int MaxGuests { get; set; }

    [MaxLength(300)]
    public required string ImageUrl { get; set; }

    public DateOnly DatePosted { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);

    public bool IsAvailable { get; set; } = true;

    public bool IsDeleted { get; set; }

    public List<Reservation> Reservations { get; set; } = [];

    public List<Review> Reviews { get; set; } = [];
}
