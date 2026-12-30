/** Breaks a long address after the @. */
export function EmailAddress({ email }: { email: string }) {
  const domainStart = email.lastIndexOf('@') + 1;

  return (
    <p className="pb-3 text-section font-heavy">
      {email.slice(0, domainStart)}
      <wbr />
      {email.slice(domainStart)}
    </p>
  );
}
