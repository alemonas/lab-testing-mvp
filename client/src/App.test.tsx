import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('shows a loading state, then renders the patient dashboard', async () => {
    render(<App />);

    expect(screen.getByText(/loading patient dashboard/i)).toBeInTheDocument();

    expect(await screen.findByText('Maria Alvarez')).toBeInTheDocument();
    expect(screen.getByText(/LDL Cholesterol trend/i)).toBeInTheDocument();
    expect(screen.getByText('AI suggestion')).toBeInTheDocument();
    expect(screen.getByText(/not a medical device/i)).toBeInTheDocument();
    expect(screen.getByText(/for the identified patient only/i)).toBeInTheDocument();
  });
});
