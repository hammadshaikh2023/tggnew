import React, { useState } from 'react';
import { Palette, Sparkles, CheckCircle2, Globe, Shield } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { Input } from '../../ui/Input';
import { saasPlatformService } from '../../../services/saas/saasPlatformService';

export const BrandingView: React.FC = () => {
  const [branding, setBranding] = useState(saasPlatformService.getBranding());
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saasPlatformService.updateBranding(branding);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Palette className="w-6 h-6 text-emerald-600" />
          Global White-Label & SaaS Branding
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Default theme colors, official platform titles, support contact URLs, and tenant custom styling rules
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform White-Label Configuration</CardTitle>
          <CardDescription>Customizable assets applied to default login portals and system footers</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Platform Brand Name"
                required
                value={branding.platformName}
                onChange={(e) => setBranding({ ...branding, platformName: e.target.value })}
              />
              <Input
                label="Tagline"
                value={branding.tagline}
                onChange={(e) => setBranding({ ...branding, tagline: e.target.value })}
              />
              <Input
                label="Primary Brand Color Hex"
                value={branding.primaryColor}
                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
              />
              <Input
                label="Accent Color Hex"
                value={branding.accentColor}
                onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
              />
              <Input
                label="Support Email Address"
                value={branding.supportEmail}
                onChange={(e) => setBranding({ ...branding, supportEmail: e.target.value })}
              />
              <Input
                label="Privacy Policy URL"
                value={branding.privacyPolicyUrl}
                onChange={(e) => setBranding({ ...branding, privacyPolicyUrl: e.target.value })}
              />
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100">
              <Button variant="primary" type="submit">
                {saved ? 'Saved Branding!' : 'Save Branding Configuration'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
