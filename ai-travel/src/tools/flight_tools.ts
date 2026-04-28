import { tool } from "@langchain/core/tools";
import { z } from "zod";

export const searchFlights = tool(
  async ({ origin, destination, date }) => {
    const flights = [
      { airline: "Air China", flight: "CA123", price: 3200, departure: `${date}T08:00`, duration: "3h 20m" },
      { airline: "China Eastern", flight: "MU456", price: 2800, departure: `${date}T10:30`, duration: "3h 45m" },
      { airline: "Hainan Airlines", flight: "HU789", price: 3500, departure: `${date}T14:00`, duration: "3h 10m" },
    ];
    return JSON.stringify({ origin, destination, date, flights });
  },
  {
    name: "search_flights",
    description: "Search for available flights between two cities on a given date",
    schema: z.object({
      origin: z.string().describe("Departure city or airport code"),
      destination: z.string().describe("Arrival city or airport code"),
      date: z.string().describe("Travel date in YYYY-MM-DD format"),
    }),
  }
);

export const bookFlight = tool(
  async ({ flightNumber, passengerName }) => {
    return JSON.stringify({
      bookingId: `FLT-${Date.now()}`,
      flightNumber,
      passengerName,
      status: "confirmed",
    });
  },
  {
    name: "book_flight",
    description: "Book a flight given a flight number and passenger name",
    schema: z.object({
      flightNumber: z.string().describe("The flight number to book"),
      passengerName: z.string().describe("Passenger full name"),
    }),
  }
);
