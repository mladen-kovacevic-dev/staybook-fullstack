using Microsoft.EntityFrameworkCore;
using StayBook.Api.Domain;

namespace StayBook.Api.Data;

public sealed class StayBookDbContext(DbContextOptions<StayBookDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();

    public DbSet<Accommodation> Accommodations => Set<Accommodation>();

    public DbSet<Reservation> Reservations => Set<Reservation>();

    public DbSet<Review> Reviews => Set<Review>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(user => user.Username)
            .IsUnique();

        modelBuilder.Entity<User>()
            .HasIndex(user => user.Email)
            .IsUnique();

        modelBuilder.Entity<Accommodation>()
            .Property(item => item.PricePerNight)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Reservation>()
            .Property(item => item.TotalPrice)
            .HasPrecision(12, 2);

        modelBuilder.Entity<Accommodation>()
            .HasOne(item => item.Host)
            .WithMany(user => user.Accommodations)
            .HasForeignKey(item => item.HostId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Reservation>()
            .HasOne(item => item.Guest)
            .WithMany(user => user.Reservations)
            .HasForeignKey(item => item.GuestId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Reservation>()
            .HasOne(item => item.Accommodation)
            .WithMany(item => item.Reservations)
            .HasForeignKey(item => item.AccommodationId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Review>()
            .HasOne(item => item.Reviewer)
            .WithMany(user => user.Reviews)
            .HasForeignKey(item => item.ReviewerId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Review>()
            .HasOne(item => item.Accommodation)
            .WithMany(item => item.Reviews)
            .HasForeignKey(item => item.AccommodationId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
