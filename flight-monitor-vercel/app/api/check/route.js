
function normalizeFlight(code){ return String(code||"").replace(/\s+/g,"").toUpperCase(); }

function extractOfferFlightNumbers(offer) {
  const segments = offer?.segments || offer?.legs?.flatMap((leg) => leg?.segments || []) || offer?.route || [];
  return segments.map((seg) => {
    const carrier = seg?.airline || seg?.airlineCode || seg?.marketing_carrier || seg?.carrierCode;
    const number = seg?.flight_number || seg?.flightNumber || seg?.number || seg?.flight_no;
    return carrier && number ? normalizeFlight(`${carrier}${number}`) : "";
  }).filter(Boolean);
}

function isExactBookedItinerary(bookedFlights, offer) {
  const booked = (bookedFlights || []).map(normalizeFlight).filter(Boolean);
  const offered = extractOfferFlightNumbers(offer);
  if (!booked.length || booked.length !== offered.length) return false;
  return booked.every((f, i) => f === offered[i]);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { flights, origin, destination, departDate, returnDate } = body;
    if (!Array.isArray(flights) || !flights.length || !origin || !destination || !departDate) {
      return Response.json({ error: "Missing flights, route, or dates." }, { status: 400 });
    }
    const apiKey = process.env.FLIGHTAPI_KEY;
    if (!apiKey) {
      return Response.json({ error: "Missing FLIGHTAPI_KEY in environment variables." }, { status: 500 });
    }

    const isRoundTrip = Boolean(returnDate);
    const endpoint = isRoundTrip ? "https://api.flightapi.io/roundtrip" : "https://api.flightapi.io/onewaytrip";
    const params = new URLSearchParams({
      api_key: apiKey,
      departure_airport_code: origin,
      arrival_airport_code: destination,
      departure_date: departDate,
      currency_code: "USD",
      adults: "1"
    });
    if (isRoundTrip) params.set("arrival_date", returnDate);

    const response = await fetch(`${endpoint}?${params.toString()}`, { cache: "no-store" });
    const json = await response.json();
    const offers = json?.data || json?.flights || [];
    const exact = offers.find((offer) => isExactBookedItinerary(flights, offer));
    if (!exact) return Response.json({ matchFound: false });

    const price = Number(exact?.price ?? exact?.fare?.price ?? 0);
    return Response.json({ matchFound: true, price, matchedFlights: extractOfferFlightNumbers(exact) });
  } catch (error) {
    return Response.json({ error: error.message || "Unexpected error." }, { status: 500 });
  }
}
