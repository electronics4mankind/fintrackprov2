import { z } from 'zod';

// ==========================================
// SECURITY UTILITIES FOR FINTRACK
// ==========================================

// Password strength validation with common breach detection
const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'abc123',
  'password1', 'letmein', 'welcome', 'admin', 'login',
  'password123', '111111', '1234567', '123123', 'iloveyou'
];

export const strongPasswordSchema = z.string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be less than 72 characters')
  .refine((password) => /[A-Z]/.test(password), {
    message: 'Password must contain at least one uppercase letter',
  })
  .refine((password) => /[a-z]/.test(password), {
    message: 'Password must contain at least one lowercase letter',
  })
  .refine((password) => /[0-9]/.test(password), {
    message: 'Password must contain at least one number',
  })
  .refine((password) => /[^A-Za-z0-9]/.test(password), {
    message: 'Password must contain at least one special character',
  })
  .refine((password) => !COMMON_PASSWORDS.includes(password.toLowerCase()), {
    message: 'This password is too common. Please choose a stronger password.',
  });

// Email validation schema
export const emailSchema = z.string()
  .trim()
  .email('Please enter a valid email address')
  .max(255, 'Email must be less than 255 characters')
  .transform(email => email.toLowerCase());

// Name validation schema
export const nameSchema = z.string()
  .trim()
  .min(1, 'Name is required')
  .max(100, 'Name must be less than 100 characters')
  .refine((name) => /^[a-zA-Z\s\-'\.]+$/.test(name), {
    message: 'Name can only contain letters, spaces, hyphens, apostrophes, and periods',
  });

// Phone validation schema
export const phoneSchema = z.string()
  .trim()
  .max(20, 'Phone number must be less than 20 characters')
  .refine((phone) => phone === '' || /^[\d\s\-\+\(\)]+$/.test(phone), {
    message: 'Phone number can only contain digits, spaces, and common phone symbols',
  })
  .optional();

// Transaction validation schemas
export const transactionAmountSchema = z.number()
  .positive('Amount must be positive')
  .max(999999999, 'Amount is too large');

export const transactionDescriptionSchema = z.string()
  .trim()
  .min(1, 'Description is required')
  .max(200, 'Description must be less than 200 characters');

export const transactionRemarksSchema = z.string()
  .trim()
  .max(500, 'Remarks must be less than 500 characters')
  .optional();

// Budget validation schemas
export const budgetLimitSchema = z.number()
  .positive('Budget limit must be positive')
  .max(999999999, 'Budget limit is too large');

// Savings goal validation schemas
export const savingsGoalSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100, 'Name must be less than 100 characters'),
  targetAmount: z.number().positive('Target amount must be positive').max(999999999, 'Amount is too large'),
  currentAmount: z.number().min(0, 'Current amount cannot be negative').max(999999999, 'Amount is too large'),
});

// Sanitize HTML to prevent XSS
export function sanitizeHtml(input: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };
  return input.replace(/[&<>"'/]/g, (char) => htmlEntities[char] || char);
}

// Validate and sanitize generic text input
export function sanitizeText(input: string, maxLength: number = 1000): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLength);
}

// Rate limiting helper for client-side
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(key: string, maxAttempts: number = 5, windowMs: number = 60000): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }
  
  if (record.count >= maxAttempts) {
    return false;
  }
  
  record.count++;
  return true;
}

export function getRateLimitRemaining(key: string): { remaining: number; resetIn: number } {
  const now = Date.now();
  const record = rateLimitMap.get(key);
  
  if (!record || now > record.resetTime) {
    return { remaining: 5, resetIn: 0 };
  }
  
  return { 
    remaining: Math.max(0, 5 - record.count), 
    resetIn: Math.ceil((record.resetTime - now) / 1000) 
  };
}

// Session security helpers
export function clearSensitiveData(): void {
  // Clear any cached sensitive data from memory
  rateLimitMap.clear();
}

// Password strength indicator
export function getPasswordStrength(password: string): {
  score: number;
  label: 'weak' | 'fair' | 'good' | 'strong';
  feedback: string[];
} {
  const feedback: string[] = [];
  let score = 0;
  
  if (password.length >= 8) score++;
  else feedback.push('Use at least 8 characters');
  
  if (password.length >= 12) score++;
  
  if (/[A-Z]/.test(password)) score++;
  else feedback.push('Add uppercase letters');
  
  if (/[a-z]/.test(password)) score++;
  else feedback.push('Add lowercase letters');
  
  if (/[0-9]/.test(password)) score++;
  else feedback.push('Add numbers');
  
  if (/[^A-Za-z0-9]/.test(password)) score++;
  else feedback.push('Add special characters');
  
  if (COMMON_PASSWORDS.includes(password.toLowerCase())) {
    score = 0;
    feedback.push('This password is too common');
  }
  
  let label: 'weak' | 'fair' | 'good' | 'strong';
  if (score <= 2) label = 'weak';
  else if (score <= 3) label = 'fair';
  else if (score <= 4) label = 'good';
  else label = 'strong';
  
  return { score, label, feedback };
}

// Secure comparison to prevent timing attacks
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

// Generate secure random ID (for client-side use only)
export function generateSecureId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Detect potential SQL injection patterns
export function containsSqlInjection(input: string): boolean {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|TRUNCATE)\b)/i,
    /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
    /(--|\|\||\/\*|\*\/)/,
    /(\b(EXEC|EXECUTE|xp_)\b)/i,
  ];
  return sqlPatterns.some(pattern => pattern.test(input));
}

// Validate UUID format
export function isValidUUID(id: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}
