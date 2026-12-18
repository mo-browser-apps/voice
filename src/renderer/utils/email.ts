/**
 * The reply addresses Drover takes. Any other address makes it refuse the whole message.
 */
const EMAIL =
  /^(?!\.)(?!.*\.\.)(?=.{1,254}$)[A-Za-z0-9_'+\-.]*[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/**
 * Returns the problem with an optional reply address, or null when it can be sent.
 */
export function getEmailError(email: string): string | null {
  const address = email.trim();
  return address === '' || EMAIL.test(address) ? null : 'Enter a valid email address.';
}
