'use client';

import { useState, useCallback, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUser, getBranding, updateBranding } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  Palette,
  Type,
  Eye,
  Image as ImageIcon,
  Paintbrush,
  Monitor,
  Smartphone,
  Code,
  Sparkles,
  Check,
  RotateCcw,
  Download,
  Save,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PRESET_COLORS = [
  { name: 'Emerald', value: '#10B981', tailwind: 'bg-emerald-500' },
  { name: 'Teal', value: '#14B8A6', tailwind: 'bg-teal-500' },
  { name: 'Violet', value: '#8B5CF6', tailwind: 'bg-violet-500' },
  { name: 'Rose', value: '#F43F5E', tailwind: 'bg-rose-500' },
  { name: 'Amber', value: '#F59E0B', tailwind: 'bg-amber-500' },
  { name: 'Sky', value: '#0EA5E9', tailwind: 'bg-sky-500' },
  { name: 'Orange', value: '#F97316', tailwind: 'bg-orange-500' },
  { name: 'Pink', value: '#EC4899', tailwind: 'bg-pink-500' },
];

const FONT_OPTIONS = [
  { name: 'Inter', value: 'Inter', sample: 'The quick brown fox' },
  { name: 'System UI', value: 'System UI', sample: 'The quick brown fox' },
  { name: 'Georgia', value: 'Georgia', sample: 'The quick brown fox' },
  { name: 'Merriweather', value: 'Merriweather', sample: 'The quick brown fox' },
  { name: 'Montserrat', value: 'Montserrat', sample: 'The quick brown fox' },
  { name: 'Playfair Display', value: 'Playfair Display', sample: 'The quick brown fox' },
  { name: 'Roboto Mono', value: 'Roboto Mono', sample: 'The quick brown fox' },
];

const CSS_SNIPPETS = [
  {
    name: 'Rounded Corners',
    icon: '🔘',
    css: `/* Rounded Corners */
.booking-card {
  border-radius: 16px !important;
}

.booking-button {
  border-radius: 12px !important;
}

.booking-input {
  border-radius: 8px !important;
}`,
  },
  {
    name: 'Gradient Header',
    icon: '🌈',
    css: `/* Gradient Header */
.booking-header {
  background: linear-gradient(135deg, var(--brand-primary), var(--brand-secondary)) !important;
  color: white !important;
}

.booking-header h1 {
  text-shadow: 0 2px 4px rgba(0,0,0,0.1);
}`,
  },
  {
    name: 'Shadow Cards',
    icon: '✨',
    css: `/* Shadow Cards */
.booking-card {
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1),
              0 8px 10px -6px rgba(0,0,0,0.05) !important;
  transition: transform 0.2s ease, box-shadow 0.2s ease !important;
}

.booking-card:hover {
  transform: translateY(-2px) !important;
  box-shadow: 0 20px 40px -10px rgba(0,0,0,0.15) !important;
}`,
  },
];

const DEFAULT_BRANDING = {
  primaryColor: '#10B981',
  secondaryColor: '#14B8A6',
  fontFamily: 'Inter',
  welcomeMessage: 'Welcome! Pick a time that works for you.',
  logoUrl: null as string | null,
  hideBranding: false,
  customCss: '',
};

export function BrandingPage() {
  const { branding, setBranding, userId } = useAppStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('appearance');
  const [fontSize, setFontSize] = useState<'compact' | 'normal' | 'large'>('normal');
  const [fontWeight, setFontWeight] = useState<'regular' | 'medium' | 'semibold'>('medium');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  const { data: user } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => getUser(userId!),
    enabled: !!userId,
  });

  // Fetch branding settings from DB
  const { data: dbBranding } = useQuery({
    queryKey: ['branding', userId],
    queryFn: () => getBranding(userId!),
    enabled: !!userId,
  });

  // Initialize Zustand store from DB data on first load
  useEffect(() => {
    if (dbBranding) {
      setBranding(dbBranding);
    }
  }, [dbBranding, setBranding]);

  // Mutation to save branding to DB
  const brandingMutation = useMutation({
    mutationFn: (data: typeof branding) => {
      if (!userId) throw new Error('Not logged in'); // FIXED: V6-M13
      return updateBranding(userId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['branding', userId] });
    },
  });

  const handleColorSelect = useCallback(
    (field: 'primaryColor' | 'secondaryColor', color: string) => {
      setBranding({ [field]: color });
    },
    [setBranding]
  );

  const handleReset = useCallback(() => {
    setBranding(DEFAULT_BRANDING);
    setFontSize('normal');
    setFontWeight('medium');
    if (userId) {
      brandingMutation.mutate(DEFAULT_BRANDING);
    }
    toast({
      title: 'Branding reset',
      description: 'All branding settings have been restored to defaults.',
    });
  }, [setBranding, toast, userId, brandingMutation]);

  const handleSave = useCallback(() => {
    if (!userId) return;
    brandingMutation.mutate(branding, {
      onSuccess: () => {
        toast({
          title: 'Branding saved',
          description: 'Your branding settings have been saved successfully.',
        });
      },
      onError: () => {
        toast({
          title: 'Error saving branding',
          description: 'Failed to save branding settings. Please try again.',
          variant: 'destructive',
        });
      },
    });
  }, [userId, branding, brandingMutation, toast]);

  const handlePreview = useCallback(() => {
    const { navigateToBookingPage } = useAppStore.getState();
    navigateToBookingPage(user?.slug || 'alex-johnson');
  }, [user]);

  const handleExportTheme = useCallback(() => {
    const themeConfig = {
      ...branding,
      fontSize,
      fontWeight,
      exportedAt: new Date().toISOString(),
      version: '1.0',
    };
    const blob = new Blob([JSON.stringify(themeConfig, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bookings-theme.json';
    a.click();
    URL.revokeObjectURL(url);
    toast({
      title: 'Theme exported',
      description: 'Your theme configuration has been downloaded as JSON.',
    });
  }, [branding, fontSize, fontWeight, toast]);

  const handleCssSnippetClick = useCallback(
    (css: string) => {
      setBranding({ customCss: css });
      toast({
        title: 'Snippet applied',
        description: 'The CSS snippet has been added to your custom styles.',
      });
    },
    [setBranding, toast]
  );

  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'compact':
        return 'text-sm';
      case 'large':
        return 'text-lg';
      default:
        return 'text-base';
    }
  };

  const getFontWeightClass = () => {
    switch (fontWeight) {
      case 'regular':
        return 'font-normal';
      case 'semibold':
        return 'font-semibold';
      default:
        return 'font-medium';
    }
  };

  const previewDate = new Date();
  const previewDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(previewDate);
    d.setDate(d.getDate() + i);
    return { day: d.toLocaleDateString('en-US', { weekday: 'short' }), date: d.getDate() };
  });

  return (
    <div className="min-h-screen p-4 md:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-500/25">
              <Palette className="w-5 h-5 text-white" />
            </div>
            <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Custom Branding</h1>
            <p className="text-muted-foreground text-sm">Customize your booking page appearance</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            onClick={handleSave}
            disabled={brandingMutation.isPending || !userId}
            className="gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white shadow-lg shadow-emerald-500/25 transition-all"
          >
            {brandingMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePreview}
            className="gap-2 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <Eye className="w-4 h-4" />
            Preview
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleReset}
            className="gap-2 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Default
          </Button>
        </div>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Settings Panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex-1 min-w-0"
        >
          <Card className="border-border/50 shadow-lg overflow-hidden">
            <div className="h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <div className="border-b border-border px-6 pt-4">
                  <TabsList className="bg-transparent h-auto p-0 gap-1">
                    <TabsTrigger
                      value="appearance"
                      className="relative px-4 py-2.5 rounded-lg data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-950/50 dark:data-[state=active]:text-emerald-400 transition-all gap-2"
                    >
                      <Paintbrush className="w-4 h-4" />
                      Appearance
                    </TabsTrigger>
                    <TabsTrigger
                      value="typography"
                      className="relative px-4 py-2.5 rounded-lg data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-950/50 dark:data-[state=active]:text-emerald-400 transition-all gap-2"
                    >
                      <Type className="w-4 h-4" />
                      Typography
                    </TabsTrigger>
                    <TabsTrigger
                      value="advanced"
                      className="relative px-4 py-2.5 rounded-lg data-[state=active]:bg-emerald-50 data-[state=active]:text-emerald-700 dark:data-[state=active]:bg-emerald-950/50 dark:data-[state=active]:text-emerald-400 transition-all gap-2"
                    >
                      <Code className="w-4 h-4" />
                      Advanced
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Appearance Tab */}
                <TabsContent value="appearance" className="p-6 space-y-8 mt-0">
                  {/* Brand Color */}
                  <motion.div
                    key="brand-color"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: branding.primaryColor }}
                      />
                      Brand Color
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map((color) => (
                        <motion.button
                          key={color.value}
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleColorSelect('primaryColor', color.value)}
                          className={`relative w-9 h-9 rounded-xl transition-all duration-200 shadow-sm ${
                            branding.primaryColor === color.value
                              ? 'ring-2 ring-offset-2 ring-emerald-500 dark:ring-offset-card'
                              : 'hover:shadow-md'
                          }`}
                          style={{ backgroundColor: color.value }}
                          title={color.name}
                        >
                          {branding.primaryColor === color.value && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 500 }}
                            >
                              <Check className="w-4 h-4 text-white mx-auto drop-shadow-sm" />
                            </motion.div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <Label htmlFor="custom-primary" className="text-xs text-muted-foreground shrink-0">
                        Custom:
                      </Label>
                      <div className="relative flex items-center">
                        <div
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded border border-border"
                          style={{ backgroundColor: branding.primaryColor }}
                        />
                        <Input
                          id="custom-primary"
                          value={branding.primaryColor}
                          onChange={(e) => setBranding({ primaryColor: e.target.value })}
                          className="pl-9 h-9 font-mono text-sm w-32"
                          placeholder="#10B981"
                        />
                      </div>
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Secondary Color */}
                  <motion.div
                    key="secondary-color"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: branding.secondaryColor }}
                      />
                      Secondary Color
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COLORS.map((color) => (
                        <motion.button
                          key={color.value}
                          whileHover={{ scale: 1.15 }}
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleColorSelect('secondaryColor', color.value)}
                          className={`relative w-9 h-9 rounded-xl transition-all duration-200 shadow-sm ${
                            branding.secondaryColor === color.value
                              ? 'ring-2 ring-offset-2 ring-teal-500 dark:ring-offset-card'
                              : 'hover:shadow-md'
                          }`}
                          style={{ backgroundColor: color.value }}
                          title={color.name}
                        >
                          {branding.secondaryColor === color.value && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 500 }}
                            >
                              <Check className="w-4 h-4 text-white mx-auto drop-shadow-sm" />
                            </motion.div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <Label htmlFor="custom-secondary" className="text-xs text-muted-foreground shrink-0">
                        Custom:
                      </Label>
                      <div className="relative flex items-center">
                        <div
                          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded border border-border"
                          style={{ backgroundColor: branding.secondaryColor }}
                        />
                        <Input
                          id="custom-secondary"
                          value={branding.secondaryColor}
                          onChange={(e) => setBranding({ secondaryColor: e.target.value })}
                          className="pl-9 h-9 font-mono text-sm w-32"
                          placeholder="#14B8A6"
                        />
                      </div>
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Welcome Message */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground">Welcome Message</Label>
                    <p className="text-xs text-muted-foreground">
                      This message is shown at the top of your public booking page
                    </p>
                    <Textarea
                      value={branding.welcomeMessage}
                      onChange={(e) => setBranding({ welcomeMessage: e.target.value })}
                      placeholder="Welcome! Pick a time that works for you."
                      className="min-h-[80px] resize-none focus-visible:ring-emerald-500/30"
                    />
                    <p className="text-xs text-muted-foreground text-right">
                      {branding.welcomeMessage.length}/200 characters
                    </p>
                  </motion.div>

                  <Separator />

                  {/* Logo Upload */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.15 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground">Logo</Label>
                    <p className="text-xs text-muted-foreground">
                      Upload your logo to display on the booking page
                    </p>
                    <div
                      className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-emerald-400 dark:hover:border-emerald-600 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-all group"
                      onClick={() =>
                        toast({
                          title: 'Logo upload',
                          description: 'File upload would be available in a production environment.',
                        })
                      }
                    >
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        className="flex flex-col items-center gap-3"
                      >
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 transition-colors">
                          <ImageIcon className="w-6 h-6 text-muted-foreground group-hover:text-emerald-500 transition-colors" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Drop your logo here, or{' '}
                            <span className="text-emerald-600 dark:text-emerald-400">browse</span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            SVG, PNG, or JPG (max 2MB)
                          </p>
                        </div>
                      </motion.div>
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Hide Bookings Branding */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 }}
                    className="flex items-center justify-between"
                  >
                    <div className="space-y-0.5">
                      <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                        Hide Bookings Branding
                        <Badge
                          variant="secondary"
                          className="bg-gradient-to-r from-amber-100 to-amber-200 text-amber-800 dark:from-amber-900/40 dark:to-amber-800/40 dark:text-amber-400 text-[10px] px-1.5 py-0"
                        >
                          <Sparkles className="w-3 h-3 mr-0.5" />
                          PRO
                        </Badge>
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Remove &quot;Powered by Bookings&quot; from your booking page
                      </p>
                    </div>
                    <Switch
                      checked={branding.hideBranding}
                      onCheckedChange={(checked) => setBranding({ hideBranding: checked })}
                      className="data-[state=checked]:bg-emerald-500"
                    />
                  </motion.div>
                </TabsContent>

                {/* Typography Tab */}
                <TabsContent value="typography" className="p-6 space-y-8 mt-0">
                  {/* Font Family */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Type className="w-4 h-4" />
                      Font Family
                    </Label>
                    <div className="grid gap-2">
                      {FONT_OPTIONS.map((font) => (
                        <motion.button
                          key={font.value}
                          whileHover={{ x: 4 }}
                          onClick={() => setBranding({ fontFamily: font.value })}
                          className={`flex items-center justify-between w-full p-3 rounded-xl border transition-all duration-200 ${
                            branding.fontFamily === font.value
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 shadow-sm'
                              : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-muted/50'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${
                                branding.fontFamily === font.value
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              Aa
                            </div>
                            <div className="text-left">
                              <p
                                className={`text-sm font-medium ${
                                  branding.fontFamily === font.value
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-foreground'
                                }`}
                              >
                                {font.name}
                              </p>
                              <p
                                className="text-xs text-muted-foreground"
                                style={{ fontFamily: font.value }}
                              >
                                {font.sample}
                              </p>
                            </div>
                          </div>
                          {branding.fontFamily === font.value && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 500 }}
                            >
                              <Check className="w-4 h-4 text-emerald-500" />
                            </motion.div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Font Size */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground">Font Size</Label>
                    <div className="flex gap-3">
                      {(['compact', 'normal', 'large'] as const).map((size) => (
                        <motion.button
                          key={size}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setFontSize(size)}
                          className={`flex-1 p-3 rounded-xl border text-center transition-all duration-200 ${
                            fontSize === size
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 shadow-sm'
                              : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                          }`}
                        >
                          <p
                            className={`font-medium capitalize ${
                              fontSize === size
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-foreground'
                            } ${
                              size === 'compact'
                                ? 'text-xs'
                                : size === 'large'
                                  ? 'text-lg'
                                  : 'text-sm'
                            }`}
                          >
                            {size}
                          </p>
                          <p
                            className={`text-muted-foreground mt-0.5 ${
                              size === 'compact' ? 'text-[10px]' : size === 'large' ? 'text-sm' : 'text-xs'
                            }`}
                          >
                            {size === 'compact'
                              ? '14px'
                              : size === 'large'
                                ? '18px'
                                : '16px'}
                          </p>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Font Weight */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground">Font Weight</Label>
                    <div className="flex gap-3">
                      {(['regular', 'medium', 'semibold'] as const).map((weight) => (
                        <motion.button
                          key={weight}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setFontWeight(weight)}
                          className={`flex-1 p-3 rounded-xl border text-center transition-all duration-200 ${
                            fontWeight === weight
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 shadow-sm'
                              : 'border-border hover:border-emerald-300 dark:hover:border-emerald-700'
                          }`}
                        >
                          <p
                            className={`capitalize ${
                              fontWeight === weight
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-foreground'
                            } ${
                              weight === 'regular'
                                ? 'font-normal'
                                : weight === 'semibold'
                                  ? 'font-semibold'
                                  : 'font-medium'
                            }`}
                          >
                            {weight}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {weight === 'regular' ? '400' : weight === 'semibold' ? '600' : '500'}
                          </p>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                </TabsContent>

                {/* Advanced Tab */}
                <TabsContent value="advanced" className="p-6 space-y-8 mt-0">
                  {/* Custom CSS */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Code className="w-4 h-4" />
                      Custom CSS
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Add custom CSS to further personalize your booking page
                    </p>
                    <Textarea
                      value={branding.customCss}
                      onChange={(e) => setBranding({ customCss: e.target.value })}
                      placeholder={`/* Your custom CSS here */\n.booking-card {\n  border-radius: 16px;\n}`}
                      className="min-h-[180px] resize-y font-mono text-sm bg-slate-950 text-emerald-400 dark:bg-slate-900 dark:text-emerald-300 border-slate-700 focus-visible:ring-emerald-500/30"
                      spellCheck={false}
                    />
                    <p className="text-xs text-muted-foreground text-right">
                      {branding.customCss.length} characters
                    </p>
                  </motion.div>

                  <Separator />

                  {/* CSS Snippets Gallery */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                      <Sparkles className="w-4 h-4" />
                      CSS Snippets Gallery
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Click a snippet to auto-fill the custom CSS editor
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {CSS_SNIPPETS.map((snippet) => (
                        <motion.button
                          key={snippet.name}
                          whileHover={{ scale: 1.02, y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleCssSnippetClick(snippet.css)}
                          className="p-4 rounded-xl border border-border hover:border-emerald-400 dark:hover:border-emerald-600 transition-all duration-200 text-left group hover:shadow-lg hover:shadow-emerald-500/5"
                        >
                          <div className="text-2xl mb-2">{snippet.icon}</div>
                          <p className="text-sm font-medium text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {snippet.name}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">Click to apply</p>
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>

                  <Separator />

                  {/* Export Theme */}
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="space-y-3"
                  >
                    <Label className="text-sm font-semibold text-foreground">Export Theme</Label>
                    <p className="text-xs text-muted-foreground">
                      Download your current branding configuration as a JSON file
                    </p>
                    <Button
                      variant="outline"
                      onClick={handleExportTheme}
                      className="gap-2 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      Export Theme as JSON
                    </Button>
                  </motion.div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </motion.div>

        {/* Right: Live Preview Panel */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="lg:w-[380px] shrink-0"
        >
          <div className="lg:sticky lg:top-6 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Live Preview
              </Label>
              <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
                <button
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-md transition-colors ${
                    previewDevice === 'desktop'
                      ? 'bg-background shadow-sm text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title="Desktop view"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-md transition-colors ${
                    previewDevice === 'mobile'
                      ? 'bg-background shadow-sm text-emerald-600 dark:text-emerald-400'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title="Mobile view"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </div>

            <Card className="border-border/50 shadow-xl overflow-hidden card-glow">
              <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
              <CardContent className="p-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={previewDevice}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.3 }}
                    className={`mx-auto ${
                      previewDevice === 'mobile' ? 'max-w-[260px]' : 'w-full'
                    }`}
                  >
                    {/* Device Mockup */}
                    <div
                      className={`rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-950 shadow-inner ${
                        previewDevice === 'mobile' ? 'rounded-[28px]' : 'rounded-xl'
                      }`}
                    >
                      {/* Phone notch for mobile */}
                      {previewDevice === 'mobile' && (
                        <div className="flex justify-center pt-1 pb-0">
                          <div className="w-20 h-4 bg-slate-200 dark:bg-slate-700 rounded-b-xl" />
                        </div>
                      )}

                      {/* Preview Header */}
                      <div
                        className="px-4 py-4 transition-colors duration-300"
                        style={{
                          background: `linear-gradient(135deg, ${branding.primaryColor}, ${branding.secondaryColor})`,
                        }}
                      >
                        <div className="flex items-center gap-2 mb-2">
                          {branding.logoUrl ? (
                            <img
                              src={branding.logoUrl}
                              alt="Logo"
                              className="w-6 h-6 rounded object-cover"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded bg-white/20 flex items-center justify-center">
                              <ImageIcon className="w-3 h-3 text-white" />
                            </div>
                          )}
                          <span className="text-white/80 text-xs font-medium">
                            {user?.name || 'Alex Johnson'}
                          </span>
                        </div>
                        <p
                          className={`text-white font-medium leading-tight ${getFontSizeClass()} ${getFontWeightClass()}`}
                          style={{ fontFamily: branding.fontFamily }}
                        >
                          {branding.welcomeMessage || 'Welcome! Pick a time that works for you.'}
                        </p>
                      </div>

                      {/* Preview Body */}
                      <div className="p-4 space-y-3" style={{ fontFamily: branding.fontFamily }}>
                        {/* Mini Calendar */}
                        <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-900/50">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-foreground">
                              {previewDate.toLocaleDateString('en-US', {
                                month: 'long',
                                year: 'numeric',
                              })}
                            </span>
                          </div>
                          <div className="grid grid-cols-7 gap-1 text-center">
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                              <span
                                key={d}
                                className="text-[9px] text-muted-foreground font-medium"
                              >
                                {d}
                              </span>
                            ))}
                            {Array.from({ length: 35 }, (_, i) => {
                              const dayNum = i - 3;
                              const isSelected = dayNum === 5;
                              const isToday = dayNum === previewDate.getDate();
                              const isAvailable =
                                dayNum > 0 &&
                                dayNum <= 28 &&
                                [1, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 21, 22, 24, 26, 28].includes(dayNum);
                              return (
                                <span
                                  key={i}
                                  className={`text-[9px] py-0.5 rounded-md transition-colors ${
                                    isSelected
                                      ? 'text-white font-bold'
                                      : isToday
                                        ? 'font-bold text-foreground'
                                        : isAvailable
                                          ? 'text-muted-foreground'
                                          : 'text-slate-300 dark:text-slate-700'
                                  }`}
                                  style={
                                    isSelected
                                      ? { backgroundColor: branding.primaryColor }
                                      : undefined
                                  }
                                >
                                  {dayNum > 0 && dayNum <= 28 ? dayNum : ''}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        {/* Mini Time Slots */}
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                            Morning
                          </p>
                          <div className="flex gap-1.5 flex-wrap">
                            {['9:00', '9:30', '10:00', '10:30'].map((time) => (
                              <span
                                key={time}
                                className="text-[9px] px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-muted-foreground"
                              >
                                {time}
                              </span>
                            ))}
                          </div>
                          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mt-1">
                            Afternoon
                          </p>
                          <div className="flex gap-1.5 flex-wrap">
                            {['1:00', '1:30', '2:00'].map((time, idx) => (
                              <span
                                key={time}
                                className={`text-[9px] px-2 py-1 rounded-md ${
                                  idx === 0
                                    ? 'text-white font-medium'
                                    : 'border border-slate-200 dark:border-slate-700 text-muted-foreground'
                                }`}
                                style={
                                  idx === 0
                                    ? { backgroundColor: branding.primaryColor }
                                    : undefined
                                }
                              >
                                {time}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Book Now Button */}
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          className="w-full py-2.5 rounded-xl text-white text-xs font-semibold transition-colors duration-300 shadow-lg"
                          style={{
                            background: `linear-gradient(135deg, ${branding.primaryColor}, ${branding.secondaryColor})`,
                            boxShadow: `0 4px 14px ${branding.primaryColor}40`,
                          }}
                        >
                          Book Now
                        </motion.button>

                        {/* Footer branding */}
                        {!branding.hideBranding && (
                          <p className="text-center text-[9px] text-slate-400 dark:text-slate-600">
                            Powered by{' '}
                            <span className="font-semibold text-slate-500 dark:text-slate-500">
                              Bookings
                            </span>
                          </p>
                        )}
                      </div>

                      {/* Mobile home bar */}
                      {previewDevice === 'mobile' && (
                        <div className="flex justify-center pb-2 pt-1">
                          <div className="w-24 h-1 bg-slate-300 dark:bg-slate-600 rounded-full" />
                        </div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </CardContent>
            </Card>

            {/* Color Palette Summary */}
            <Card className="border-border/50 shadow-md overflow-hidden">
              <CardContent className="p-4">
                <p className="text-xs font-semibold text-muted-foreground mb-3 uppercase tracking-wider">
                  Current Theme
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-1">
                    <div
                      className="w-8 h-8 rounded-lg border-2 border-background shadow-sm transition-colors duration-300"
                      style={{ backgroundColor: branding.primaryColor }}
                      title="Brand Color"
                    />
                    <div
                      className="w-8 h-8 rounded-lg border-2 border-background shadow-sm transition-colors duration-300"
                      style={{ backgroundColor: branding.secondaryColor }}
                      title="Secondary Color"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {branding.fontFamily} &middot; {fontSize} &middot; {fontWeight}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {branding.primaryColor} / {branding.secondaryColor}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
