export interface SignInCredentials {
  email: string;
  password: string;
}

export interface RegistrationDetails extends SignInCredentials {
  fullName: string;
}

export class AuthenticationNotConfiguredError extends Error {
  constructor() {
    super(
      'Authentication is not configured yet. Your credentials were not sent or stored. Connect Supabase Auth or another authentication backend to enable this feature.'
    );
    this.name = 'AuthenticationNotConfiguredError';
  }
}

export async function signInWithEmailPassword(
  credentials: SignInCredentials
): Promise<void> {
  void credentials;
  throw new AuthenticationNotConfiguredError();
}

export async function registerWithEmailPassword(
  details: RegistrationDetails
): Promise<void> {
  void details;
  throw new AuthenticationNotConfiguredError();
}
