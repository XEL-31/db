import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const DublajBoxLogo: React.FC<LogoProps> = ({
  className = '',
  size = 'md'
}) => {
  const heightClasses = {
    sm: 'h-8 sm:h-9',
    md: 'h-9 sm:h-10 md:h-11',
    lg: 'h-12 sm:h-14 md:h-16'
  };

  return (
    <div className={`relative flex items-center group select-none cursor-pointer flex-shrink-0 ${className}`}>
      {/* High-Resolution Clean DUBLAJBOX Logo */}
      <img
        src="/dublajbox-transparent-logo.png"
        alt="DUBLAJBOX"
        className={`relative ${heightClasses[size]} w-auto max-w-[160px] sm:max-w-[200px] md:max-w-[250px] object-contain group-hover:opacity-90 transition-opacity duration-200`}
      />
    </div>
  );
};
