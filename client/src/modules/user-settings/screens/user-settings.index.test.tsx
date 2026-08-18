import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import UserSettingsScreen from './user-settings.index';

describe('UserSettingsScreen', () => {
  it('shows a loading state, then renders the account information', async () => {
    render(<UserSettingsScreen />);

    expect(screen.getByText(/loading account information/i)).toBeInTheDocument();

    expect(await screen.findByText('Maria Alvarez')).toBeInTheDocument();
    expect(screen.getByText('maria.alvarez@example.com')).toBeInTheDocument();
  });
});
