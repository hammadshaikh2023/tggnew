/**
 * The Great Garden School OS - Application Configuration
 */

export const APP_CONFIG = {
  name: 'The Great Garden School OS',
  shortName: 'TGG School OS',
  version: '2026.1.0-enterprise',
  releaseChannel: 'production',
  defaultTenant: {
    id: 'org_the_great_garden',
    code: 'TGG',
    name: 'The Great Garden',
    motto: 'Cultivating Minds, Nurturing Character, Growing Leaders',
    primaryCampusId: 'campus_tgg_main',
    campuses: [
      {
        id: 'campus_tgg_main',
        code: 'TGG-MAIN',
        name: 'The Great Garden - Main Campus (Senior & Middle)',
        shortName: 'Main Campus',
        city: 'Metropolis',
        capacity: 2500,
        enrolled: 1840,
        isMainCampus: true,
      },
      {
        id: 'campus_tgg_junior',
        code: 'TGG-JUNIOR',
        name: 'The Great Garden - Junior Campus (Primary & Early Years)',
        shortName: 'Junior Campus',
        city: 'Greenwood',
        capacity: 1200,
        enrolled: 920,
        isMainCampus: false,
      },
    ],
  },
  supportedLocales: ['en-US', 'ar-SA', 'es-ES', 'fr-FR'],
  defaultCurrency: 'USD',
  currencySymbol: '$',
  security: {
    sessionTimeoutMinutes: 60,
    maxLoginAttempts: 5,
    lockoutDurationMinutes: 15,
    require2FAForStaff: true,
    passwordMinLength: 8,
  },
  offlineStorage: {
    dbName: 'TGG_SchoolOS_OfflineDB',
    dbVersion: 1,
    syncIntervalSeconds: 30,
  },
};
