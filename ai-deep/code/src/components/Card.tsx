import React from 'react';

export interface CardProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  imageUrl?: string;
  imageAlt?: string;
  tags?: string[];
  actionButton?: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outline' | 'hover';
  className?: string;
  children?: React.ReactNode;
  onClick?: () => void;
}

const Card: React.FC<CardProps> = ({
  title,
  description,
  icon,
  imageUrl,
  imageAlt = 'Card image',
  tags,
  actionButton,
  variant = 'default',
  className = '',
  children,
  onClick,
}) => {
  const baseClasses = 'rounded-xl transition-all duration-300 overflow-hidden';
  
  const variantClasses = {
    default: 'bg-white border border-gray-200',
    elevated: 'bg-white shadow-md hover:shadow-lg',
    outline: 'border-2 border-gray-300 bg-transparent',
    hover: 'bg-white border border-gray-200 hover:shadow-lg hover:-translate-y-1 cursor-pointer',
  };
  
  const handleClick = () => {
    if (onClick) {
      onClick();
    }
  };
  
  return (
    <div 
      className={`${baseClasses} ${variantClasses[variant]} ${className} ${onClick ? 'cursor-pointer' : ''}`}
      onClick={handleClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {imageUrl && (
        <div className="relative h-48 overflow-hidden">
          <img 
            src={imageUrl} 
            alt={imageAlt}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          />
        </div>
      )}
      
      <div className="p-6">
        {icon && (
          <div className="mb-4 inline-flex items-center justify-center w-12 h-12 rounded-lg bg-blue-100 text-blue-600">
            {icon}
          </div>
        )}
        
        {tags && tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {tags.map((tag, index) => (
              <span 
                key={index}
                className="inline-block px-2 py-1 text-xs font-medium text-blue-700 bg-blue-100 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        
        {title && (
          <h3 className="text-xl font-semibold text-gray-900 mb-2">
            {title}
          </h3>
        )}
        
        {description && (
          <p className="text-gray-600 mb-4">
            {description}
          </p>
        )}
        
        {children}
        
        {actionButton && (
          <div className="mt-6">
            {actionButton}
          </div>
        )}
      </div>
    </div>
  );
};

export default Card;