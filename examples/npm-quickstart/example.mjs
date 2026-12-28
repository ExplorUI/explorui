import { validate, render } from './explorui/src/index.mjs';

const spec = {
  schemaVersion: 1,
  type: 'parameter-calculator',
  title: 'Workshop seats',
  summary: 'Estimate capacity for multiple workshops.',
  fallback: ['2 workshops × 10 seats = 20 seats.'],
  operation: 'product',
  inputs: [
    { id: 'workshops', label: 'Workshops', min: 0, max: 20, initial: 2 },
    { id: 'seats', label: 'Seats per workshop', min: 0, max: 100, initial: 10 }
  ],
  unit: 'seats'
};

render(document.querySelector('#mount'), validate(spec));
