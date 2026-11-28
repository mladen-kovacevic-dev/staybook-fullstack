using System.ComponentModel.DataAnnotations;

namespace StayBook.Api.Domain;

public sealed class Review
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid AccommodationId { get; set; }

    public Accommodation? Accommodation { get; set; }

    public Guid ReviewerId { get; set; }

    public User? Reviewer { get; set; }

    [MaxLength(120)]
    public required string Title { get; set; }

    [MaxLength(1200)]
    public required string Content { get; set; }

    public int Rating { get; set; }

    [MaxLength(300)]
    public string? ImageUrl { get; set; }

    public ReviewStatus Status { get; set; } = ReviewStatus.Created;

    public bool IsDeleted { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
