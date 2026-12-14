/** Dynamic Expo config — EAS projectId from env after `eas init`. */
const appJson = {
  "expo": {
    "name": "Sawa",
    "slug": "sawa",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "sawa",
    "userInterfaceStyle": "automatic",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#2433ff"
    },
    "primaryColor": "#2433ff",
    "ios": {
      "supportsTablet": false,
      "bundleIdentifier": "app.bitajo.mobile",
      "buildNumber": "1",
      "infoPlist": {
        "NSFaceIDUsageDescription": "Sawa uses Face ID to unlock your wallet session.",
        "UIBackgroundModes": [
          "remote-notification"
        ],
        "CFBundleAllowMixedLocalizations": true,
        "NSCameraUsageDescription": "Sawa uses the camera to capture your ID and selfie for verification.",
        "NSPhotoLibraryUsageDescription": "Sawa needs photo access so you can upload identity documents."
      },
      "privacyManifests": {
        "NSPrivacyAccessedAPITypes": [
          {
            "NSPrivacyAccessedAPIType": "NSPrivacyAccessedAPICategoryUserDefaults",
            "NSPrivacyAccessedAPITypeReasons": [
              "CA92.1"
            ]
          }
        ]
      },
      "config": {
        "usesNonExemptEncryption": false
      }
    },
    "android": {
      "package": "app.bitajo.mobile",
      "versionCode": 1,
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#2433ff"
      },
      "permissions": [
        "USE_BIOMETRIC",
        "USE_FINGERPRINT",
        "RECEIVE_BOOT_COMPLETED",
        "VIBRATE",
        "POST_NOTIFICATIONS",
        "INTERNET",
        "CAMERA",
        "READ_MEDIA_IMAGES"
      ],
      "googleServicesFile": "./google-services.json",
      "playStoreUrl": "https://play.google.com/store/apps/details?id=app.bitajo.mobile"
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      [
        "expo-local-authentication",
        {
          "faceIDPermission": "Allow Sawa to use Face ID to unlock your wallet."
        }
      ],
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#2433ff",
          "defaultChannel": "default"
        }
      ],
      [
        "expo-camera",
        {
          "cameraPermission": "Allow Sawa to use the camera for identity verification.",
          "microphonePermission": false,
          "recordAudioAndroid": false
        }
      ],
      [
        "expo-image-picker",
        {
          "photosPermission": "Allow Sawa to access photos for identity documents."
        }
      ],
      "expo-screen-capture"
    ],
    "extra": {
      "eas": {
        "projectId": "00000000-0000-0000-0000-000000000000"
      },
      "router": {
        "origin": false
      },
      "privacyPolicyUrl": "https://sawamoney.com/privacy",
      "termsOfServiceUrl": "https://sawamoney.com/terms",
      "cookiePolicyUrl": "https://sawamoney.com/cookies",
      "acceptableUseUrl": "https://sawamoney.com/acceptable-use",
      "legalHubUrl": "https://sawamoney.com/legal",
      "supportEmail": "support@sawamoney.com"
    },
    "owner": "sawa",
    "runtimeVersion": {
      "policy": "appVersion"
    },
    "updates": {
      "url": "https://u.expo.dev/00000000-0000-0000-0000-000000000000"
    }
  }
};

const projectId =
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
  process.env.EAS_PROJECT_ID ||
  appJson.expo.extra?.eas?.projectId ||
  "00000000-0000-0000-0000-000000000000";

appJson.expo.extra = {
  ...appJson.expo.extra,
  eas: { ...(appJson.expo.extra?.eas || {}), projectId },
};
appJson.expo.updates = {
  ...(appJson.expo.updates || {}),
  url: `https://u.expo.dev/${projectId}`,
};

module.exports = appJson;
