using System.ComponentModel.DataAnnotations;

namespace StayBook.Api.Domain;

public sealed class User
{
    public Guid Id { get; set; } = Guid.NewGuid();

    [MaxLength(40)]
    public required string Username { get; set; }

    [MaxLength(512)]
    public required string PasswordHash { get; set; }

    [MaxLength(80)]
    public required string FirstName { get; set; }

    [MaxLength(80)]
    public required string LastName { get; set; }

    [MaxLength(160)]
    public required string Email { get; set; }

    public DateOnly BirthDate { get; set; }

    [MaxLength(24)]
    public required string Gender { get; set; }

    public UserRole Role { get; set; }

    public bool IsDeleted { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Accommodation> Accommodations { get; set; } = [];

    public List<Reservation> Reservations { get; set; } = [];

    public List<Review> Reviews { get; set; } = [];
}
