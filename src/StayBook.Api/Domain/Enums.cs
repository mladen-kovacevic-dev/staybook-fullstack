namespace StayBook.Api.Domain;

public enum UserRole
{
    Guest,
    Host,
    Admin
}

public enum AccommodationType
{
    Hotel,
    Apartment,
    Hostel,
    Villa,
    Cabin
}

public enum ReservationStatus
{
    Created,
    Approved,
    Cancelled,
    Finished
}

public enum ReviewStatus
{
    Created,
    Approved,
    Rejected
}
