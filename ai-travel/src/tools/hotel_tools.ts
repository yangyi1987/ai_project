import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const searchHotels = tool(
  async ({ city, checkIn, checkOut }) => {
    const hotels = [
      { name: "Grand Hotel", stars: 5, pricePerNight: 1200, location: "City Center" },
      { name: "Comfort Inn", stars: 3, pricePerNight: 480, location: "Near Airport" },
      { name: "Seaside Resort", stars: 4, pricePerNight: 850, location: "Waterfront" },
    ];
    return JSON.stringify({ city, checkIn, checkOut, hotels });
  },
  {
    name: "search_hotels",
    description: "Search for available hotels in a city for given dates",
    schema: z.object({
      city: z.string().describe("City name"),
      checkIn: z.string().describe("Check-in date YYYY-MM-DD"),
      checkOut: z.string().describe("Check-out date YYYY-MM-DD"),
    }),
  }
);

export const bookHotel = tool(
  async ({ hotelName, guestName, checkIn, checkOut }) => {
    return JSON.stringify({
      bookingId: `HTL-${Date.now()}`,
      hotelName,
      guestName,
      checkIn,
      checkOut,
      status: "confirmed",
    });
  },
  {
    name: "book_hotel",
    description: "Book a hotel room",
    schema: z.object({
      hotelName: z.string().describe("Hotel name"),
      guestName: z.string().describe("Guest full name"),
      checkIn: z.string().describe("Check-in date"),
      checkOut: z.string().describe("Check-out date"),
    }),
  }
);
