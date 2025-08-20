# HyperDiaScan

## Overview

HyperDiaScan is a cross-platform health monitoring web application designed to help users with hypertension and diabetes management through nutrition label scanning and analysis. The application uses OCR technology to extract nutritional information from food labels and provides AI-powered analysis to identify potential health risks.

The system is built as a responsive, mobile-first progressive web application that works seamlessly across different screen sizes and devices. Users can scan nutrition labels, receive detailed health analysis based on medical guidelines, and track their scanning history for ongoing health management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built using React with TypeScript, utilizing a modern component-based architecture. The application uses Wouter for lightweight client-side routing and TanStack Query for efficient data fetching and caching. The UI is constructed using shadcn/ui components built on top of Radix UI primitives, styled with TailwindCSS for responsive design.

The application follows a mobile-first approach with dedicated components for mobile navigation and responsive layouts. State management is handled through React Context for authentication and React Query for server state management.

### Authentication System
Firebase Authentication is used for user management, providing email/password authentication with secure user sessions. The authentication context wraps the entire application, managing user state and protecting routes through higher-order components.

### Data Storage Strategy
The application employs a hybrid data storage approach:
- **Primary Storage**: Firebase Firestore for production data persistence
- **Local Storage**: In-memory storage implementation for development/caching purposes
- **Database Schema**: PostgreSQL schema defined with Drizzle ORM for potential server-side extensions

### OCR and AI Analysis Pipeline
The nutrition analysis system consists of multiple stages:
- **OCR Processing**: Tesseract.js for client-side text extraction from nutrition labels
- **Rule-Based Analysis**: Custom nutrition analyzer using medical guidelines for hypertension and diabetes risk assessment
- **AI Enhancement**: Optional OpenAI integration for natural language summaries and explanations
- **Scoring System**: Color-coded risk assessment (green/orange/red) based on multiple nutritional factors

### Component Architecture
The application is structured with:
- **Page Components**: Route-level components for major application screens
- **UI Components**: Reusable shadcn/ui components for consistent design
- **Context Providers**: Authentication and global state management
- **Custom Hooks**: Mobile detection and toast notifications
- **Utility Libraries**: Nutrition analysis, Firebase integration, and AI processing

### Backend Infrastructure
The backend uses Express.js with TypeScript for API endpoints, though most functionality is handled client-side through Firebase services. The server includes:
- Health check endpoints
- Development tools integration (Vite middleware)
- Storage abstraction layer for potential database operations

### Build and Development System
The project uses Vite for development and building, with ESBuild for server-side compilation. The configuration supports:
- Hot module replacement in development
- TypeScript compilation for both client and server
- Path aliases for clean imports
- Replit-specific development tools integration

## External Dependencies

### Core Infrastructure
- **Firebase**: Authentication, Firestore database, and cloud storage
- **Neon Database**: PostgreSQL hosting (configured but not actively used)
- **OpenAI API**: Optional AI-powered nutrition analysis summaries

### Frontend Libraries
- **React Ecosystem**: React 18 with TypeScript, Wouter for routing, TanStack Query for data fetching
- **UI Framework**: shadcn/ui components, Radix UI primitives, TailwindCSS for styling
- **Form Management**: React Hook Form with Zod validation
- **OCR Processing**: Tesseract.js for client-side text extraction

### Development Tools
- **Build Tools**: Vite for bundling, ESBuild for server compilation
- **Database**: Drizzle ORM with PostgreSQL dialect
- **Code Quality**: TypeScript for type safety, PostCSS for CSS processing

### Third-Party Services
- **Firebase Services**: Authentication, Firestore, Cloud Storage
- **AI Services**: OpenAI GPT-4 for nutrition analysis explanations
- **Database Services**: Neon for PostgreSQL hosting (backup/future use)

The application is designed to work primarily client-side with Firebase, reducing server dependency while maintaining the flexibility to add server-side features when needed.