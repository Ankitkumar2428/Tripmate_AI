const ALLOWED_STYLES = ['Budget', 'Moderate', 'Luxury', 'Adventure', 'Family', 'Romantic'];

/**
 * Validate and normalize trip generation input from the client.
 * Returns { valid, errors, normalized }.
 */
export function validateTripInput(payload = {}) {
  const errors = [];

  const source = typeof payload.source === 'string' ? payload.source.trim() : '';
  const destination = typeof payload.destination === 'string' ? payload.destination.trim() : '';
  const startDateRaw = payload.startDate;
  const endDateRaw = payload.endDate;
  const travellers = Number(payload.travellers);
  const budget = Number(payload.budget);
  const travelStyle = typeof payload.travelStyle === 'string' ? payload.travelStyle.trim() : 'Moderate';
  const interests = Array.isArray(payload.interests)
    ? payload.interests.map((item) => String(item).trim()).filter(Boolean)
    : [];
  const preferredTransport =
    typeof payload.preferredTransport === 'string' && payload.preferredTransport.trim()
      ? payload.preferredTransport.trim()
      : 'Any';
  const additionalRequirements =
    typeof payload.additionalRequirements === 'string' ? payload.additionalRequirements.trim() : '';

  if (source.length < 2) {
    errors.push('Starting location must be at least 2 characters.');
  }
  if (destination.length < 2) {
    errors.push('Destination must be at least 2 characters.');
  }

  const startDate = new Date(startDateRaw);
  const endDate = new Date(endDateRaw);

  if (!startDateRaw || Number.isNaN(startDate.getTime())) {
    errors.push('A valid departure date is required.');
  }
  if (!endDateRaw || Number.isNaN(endDate.getTime())) {
    errors.push('A valid return date is required.');
  }

  let durationDays = 1;
  if (!Number.isNaN(startDate.getTime()) && !Number.isNaN(endDate.getTime())) {
    const diffMs = endDate.getTime() - startDate.getTime();
    if (diffMs < 0) {
      errors.push('Return date must be on or after the departure date.');
    } else {
      durationDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
      if (durationDays > 21) {
        errors.push('Trip duration cannot exceed 21 days for detailed multi-agent planning.');
      }
    }
  }

  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 30) {
    errors.push('Number of travellers must be a whole number between 1 and 30.');
  }

  if (!Number.isFinite(budget) || budget < 1000 || budget > 10000000) {
    errors.push('Budget must be between ₹1,000 and ₹1,00,00,000.');
  }

  if (!ALLOWED_STYLES.includes(travelStyle)) {
    errors.push(`Travel style must be one of: ${ALLOWED_STYLES.join(', ')}.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      source,
      destination,
      startDate,
      endDate,
      durationDays,
      travellers,
      budget: Math.round(budget),
      travelStyle,
      interests: interests.length ? interests : ['Sightseeing', 'Local Culture'],
      preferredTransport,
      additionalRequirements,
    },
  };
}

export { ALLOWED_STYLES };
