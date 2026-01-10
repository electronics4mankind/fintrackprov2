import { Shield, Lock, Database, Key, CheckCircle, AlertTriangle, Info } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface SecurityFeature {
  name: string;
  description: string;
  status: 'active' | 'enabled' | 'recommended';
  icon: typeof Shield;
}

const securityFeatures: SecurityFeature[] = [
  {
    name: 'Row-Level Security (RLS)',
    description: 'Your data is protected at the database level. Only you can access your own transactions, budgets, and savings goals.',
    status: 'active',
    icon: Database,
  },
  {
    name: 'End-to-End Encryption',
    description: 'All data transmitted between your device and our servers is encrypted using TLS 1.3.',
    status: 'active',
    icon: Lock,
  },
  {
    name: 'Secure Authentication',
    description: 'JWT-based authentication with secure session management and automatic token refresh.',
    status: 'active',
    icon: Key,
  },
  {
    name: 'Password Protection',
    description: 'Passwords are hashed using bcrypt with salt. We never store plain-text passwords.',
    status: 'active',
    icon: Shield,
  },
  {
    name: 'Input Validation',
    description: 'All user inputs are validated and sanitized to prevent injection attacks and data corruption.',
    status: 'active',
    icon: CheckCircle,
  },
  {
    name: 'Rate Limiting',
    description: 'Protection against brute-force attacks with intelligent rate limiting on authentication endpoints.',
    status: 'enabled',
    icon: AlertTriangle,
  },
];

export function SecurityOverview() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
              <Shield className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <CardTitle>Security Status</CardTitle>
              <CardDescription>Your account is protected</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {securityFeatures.map((feature) => (
              <div 
                key={feature.name}
                className="flex items-start gap-4 p-4 rounded-xl bg-muted/50"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                  <feature.icon className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium">{feature.name}</h3>
                    <Badge 
                      variant={feature.status === 'active' ? 'default' : 'secondary'}
                      className={feature.status === 'active' ? 'bg-green-500/20 text-green-600 hover:bg-green-500/30' : ''}
                    >
                      {feature.status === 'active' ? 'Active' : 'Enabled'}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Info className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>Data Privacy</CardTitle>
              <CardDescription>How we protect your information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 rounded-xl bg-muted/50">
            <h3 className="font-medium mb-2">Your Data, Your Control</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                Your financial data is stored securely and only accessible by you
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                We never sell or share your personal information with third parties
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                You can export or delete your data at any time
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                All backups are encrypted with AES-256 encryption
              </li>
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-muted/50">
            <h3 className="font-medium mb-2">Compliance & Standards</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                GDPR compliant data handling
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                Industry-standard security practices
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                Regular security audits and updates
              </li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
