# MySender - Bulk Messaging App

## Overview
MySender is a local-first bulk messaging app built with React Native/Expo. It allows users to send personalized messages to multiple contacts using templates with variable substitution.

## Key Features
- **Bulk Messaging**: Send personalized messages to multiple contacts at once
- **Message Templates**: Create reusable templates with variables like {first_name} and {last_name}
- **Contact Management**: Import contacts from device, organize into groups
- **Message Scheduling**: Schedule messages for future delivery
- **Message History**: Track sent, scheduled, and failed messages

## Architecture

### Frontend (Expo/React Native)
- **Navigation**: React Navigation 7 with bottom tabs and native stack
- **State Management**: React hooks with custom data hooks
- **Data Persistence**: AsyncStorage for local storage
- **Device Integration**: expo-contacts for contact import

### Key Directories
- `/client/screens/` - All screen components
- `/client/components/` - Reusable UI components
- `/client/hooks/` - Custom hooks for data management
- `/client/navigation/` - Navigation configuration
- `/client/lib/storage.ts` - AsyncStorage utilities
- `/client/types/index.ts` - TypeScript type definitions

### Backend (Express)
- Minimal Express server for serving static Expo files
- No database required - all data stored locally on device

## Data Models

### Contact
- id, firstName, lastName, phone, email, tags, createdAt

### Group
- id, name, memberIds, createdAt

### Template
- id, name, content (with {variables}), createdAt, updatedAt

### Message
- id, content, recipientIds, status (sent/scheduled/failed), sentAt, scheduledAt, createdAt

## Variable Substitution
Templates support variable insertion:
- `{first_name}` - Replaced with contact's first name
- `{last_name}` - Replaced with contact's last name

## Design System
- iOS 26 liquid glass design language
- Color theme in `/client/constants/theme.ts`
- Primary color: #007AFF (iOS blue)
- Uses Feather icons from @expo/vector-icons

## Development
- Expo app runs on port 8081
- Express server runs on port 5000
- Hot module reloading enabled

## User Preferences
- Local-first architecture (no cloud sync)
- No authentication required
- iOS-style UI with liquid glass effects
