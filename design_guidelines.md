# Design Guidelines: SendHype-Style Bulk Messaging iOS App

## Architecture Decisions

### Authentication
**No Auth Required** - This is a local-first utility app with no user accounts or cloud sync.

**Profile/Settings Screen Required:**
- User-customizable avatar (1 preset avatar: minimalist chat bubble icon)
- Display name field (defaults to device owner name)
- App preferences:
  - Default message signature toggle
  - Notification preferences for scheduled sends
  - Theme preference (System/Light/Dark)
  - Data management (clear history, export contacts)

### Navigation
**Tab Navigation** (4 tabs + Floating Action Button)

Root tabs:
1. **Messages** - View sent/scheduled history
2. **Contacts** - Manage contacts and groups
3. **Templates** - Saved message templates
4. **Settings** - App preferences and profile

**Floating Action Button:** Primary "Compose" action (always visible, centered above tab bar)

### Screen Specifications

#### 1. Compose Screen (Modal)
- **Purpose:** Create and send bulk personalized messages
- **Layout:**
  - Custom header with "Cancel" (left) and "Send/Schedule" (right)
  - Scrollable form with sections:
    - Recipient selection (tappable chip list with "Add Recipients" button)
    - Message composer (multiline text input with variable insertion toolbar)
    - Preview section (expandable card showing 3 sample personalizations)
    - Schedule toggle (expands to show date/time picker)
  - Submit buttons in header (Send Now / Schedule)
- **Safe Area:** Top: insets.top + Spacing.xl, Bottom: insets.bottom + Spacing.xl

#### 2. Messages Screen (Tab 1)
- **Purpose:** View message history and scheduled sends
- **Layout:**
  - Transparent header with title "Messages" and filter icon (right)
  - Segmented control (Sent / Scheduled / Failed)
  - Scrollable list of message cards showing:
    - Message preview (truncated)
    - Recipient count badge
    - Timestamp or scheduled time
    - Status indicator (delivered/pending/failed)
  - Empty state: illustration + "No messages yet" text + "Start Composing" button
- **Safe Area:** Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

#### 3. Contacts Screen (Tab 2)
- **Purpose:** Manage contacts and custom groups
- **Layout:**
  - Transparent header with search bar and "+" button (right) to import/add
  - Two-tab segmented control (All Contacts / Groups)
  - Scrollable list with alphabetical section headers
  - Contact rows: avatar, name, phone preview
  - Group rows: group icon, name, member count
- **Safe Area:** Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

#### 4. Templates Screen (Tab 3)
- **Purpose:** Manage reusable message templates
- **Layout:**
  - Transparent header with title "Templates" and "+" button (right)
  - Scrollable list of template cards:
    - Template name (editable inline)
    - Message preview (truncated, 2 lines max)
    - Variable tags displayed as pills
    - Swipe actions: Edit, Duplicate, Delete
  - Empty state: "Create your first template" with illustration
- **Safe Area:** Top: headerHeight + Spacing.xl, Bottom: tabBarHeight + Spacing.xl

#### 5. Settings Screen (Tab 4)
- **Purpose:** App preferences and user profile
- **Layout:**
  - Default navigation header with title "Settings"
  - Scrollable grouped list:
    - Profile section (avatar, display name)
    - Preferences section
    - Data & Privacy section
    - About section (version, privacy policy, terms)
- **Safe Area:** Top: Spacing.xl, Bottom: tabBarHeight + Spacing.xl

#### 6. Contact Detail Screen (Stack)
- **Purpose:** View/edit individual contact details
- **Layout:**
  - Custom header with "Back" (left) and "Edit/Save" (right)
  - Scrollable form with avatar at top
  - Sections: Basic info, Custom fields, Groups, Message history
- **Safe Area:** Top: insets.top + Spacing.xl, Bottom: insets.bottom + Spacing.xl

## Design System

### Color Palette
**Primary:** iOS system blue (#007AFF) - for primary actions and accents
**Secondary:** iOS system purple (#AF52DE) - for scheduled messages
**Success:** iOS system green (#34C759) - for sent/delivered status
**Warning:** iOS system orange (#FF9500) - for pending status
**Error:** iOS system red (#FF3B30) - for failed messages
**Background (Light):** #FFFFFF / #F2F2F7 (grouped)
**Background (Dark):** #000000 / #1C1C1E (grouped)
**Text Primary:** System label color
**Text Secondary:** System secondaryLabel color

### Typography
- **Large Title:** SF Pro Display, 34pt, Bold (screen headers)
- **Title 1:** SF Pro Display, 28pt, Regular
- **Title 2:** SF Pro Display, 22pt, Regular (section headers)
- **Headline:** SF Pro Text, 17pt, Semibold (card titles)
- **Body:** SF Pro Text, 17pt, Regular (message content)
- **Callout:** SF Pro Text, 16pt, Regular (metadata)
- **Footnote:** SF Pro Text, 13pt, Regular (timestamps)
- **Caption:** SF Pro Text, 12pt, Regular (badges)

### Visual Design
**Icons:** Use SF Symbols exclusively
- Compose: plus.circle.fill
- Messages: text.bubble.fill
- Contacts: person.2.fill
- Templates: doc.text.fill
- Settings: gear
- Schedule: clock.fill
- Groups: folder.fill
- Failed: exclamationmark.triangle.fill

**Touchable Feedback:**
- List rows: System highlight on press
- Buttons: 0.6 opacity on press
- Cards: subtle scale down (0.98) on press

**Floating Action Button:**
- Size: 56pt diameter circle
- Position: Bottom center, 16pt above tab bar
- Shadow: shadowOffset (0, 2), shadowOpacity 0.10, shadowRadius 2
- Icon: plus (24pt, white)
- Background: Primary color gradient

**Cards:**
- Corner radius: 12pt
- Background: System secondarySystemGroupedBackground
- No shadow (use in grouped list style)

**Form Elements:**
- Text inputs: System rounded rectangle style with 8pt corner radius
- Minimum touch target: 44pt × 44pt (per HIG)
- Chip/tag pills: 20pt height, 8pt corner radius, subtle background

### Critical Assets
**1 Avatar Preset:**
- Minimalist chat bubble icon in primary color on light background circle
- Style: flat, friendly, matches iOS aesthetic

**Empty State Illustrations (3 required):**
1. Messages empty: speech bubbles with sparkles
2. Templates empty: document with placeholder lines
3. Contacts empty: address book outline

All illustrations must be:
- Simple line art style
- Single color (adapts to dark/light mode)
- Maximum 120pt × 120pt

### Accessibility
- Support Dynamic Type (all text scales)
- VoiceOver labels for all interactive elements
- Minimum contrast ratio 4.5:1 for text
- Haptic feedback on primary actions (light impact)
- Reduce Motion: disable card scale animations