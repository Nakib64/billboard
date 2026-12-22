import React from 'react';

export function TinScrews({ inset = '5px' }: { inset?: string }) {
  return (
    <>
      <span className="tin-screw" style={{ top: inset, left: inset }} aria-hidden="true" />
      <span className="tin-screw" style={{ top: inset, right: inset }} aria-hidden="true" />
      <span className="tin-screw" style={{ bottom: inset, left: inset }} aria-hidden="true" />
      <span className="tin-screw" style={{ bottom: inset, right: inset }} aria-hidden="true" />
    </>
  );
}

export function TinSign({
  variant,
  children,
  className = '',
  screws = true,
}: {
  variant: 'yellow' | 'blue' | 'green' | 'red';
  children: React.ReactNode;
  className?: string;
  screws?: boolean;
}) {
  const colorClass =
    variant === 'yellow'
      ? 'tin-yellow'
      : variant === 'blue'
        ? 'tin-blue'
        : variant === 'green'
          ? 'tin-green'
          : 'tin-red';
  return (
    <div className={`tin-sign ${colorClass} ${className}`}>
      {screws && <TinScrews />}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
