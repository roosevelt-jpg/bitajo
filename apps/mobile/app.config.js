/** Dynamic Expo config — EAS projectId from env after `eas init`. */
const appJson = {
  "expo": {
    "name": "Bitajo",
    "slug": "bitajo",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "bitajo",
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
        "NSFaceIDUsageDescription": "Bitajo uses Face ID to unlock your wallet session.",
        "UIBackgroundModes": [
          "remote-notification"
        ],
        "CFBundleAllowMixedLocalizations": true,
        "NSCameraUsageDescription": "Bitajo uses the camera to capture your ID and selfie for verification.",
        "NSPhotoLibraryUsageDescription": "Bitajo needs photo access so you can upload identity documents."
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
          "faceIDPermission": "Allow Bitajo to use Face ID to unlock your wallet."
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
          "cameraPermission": "Allow Bitajo to use the camera for identity verification.",
          "microphonePermission": false,
          "recordAudioAndroid": false
        }
      ],
      [
        "expo-image-picker",
        {
          "photosPermission": "Allow Bitajo to access photos for identity documents."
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
      "privacyPolicyUrl": "https://bitajo.app/privacy",
      "termsOfServiceUrl": "https://bitajo.app/terms",
      "cookiePolicyUrl": "https://bitajo.app/cookies",
      "acceptableUseUrl": "https://bitajo.app/acceptable-use",
      "legalHubUrl": "https://bitajo.app/legal",
      "supportEmail": "support@bitajo.app"
    },
    "owner": "bitajo",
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
