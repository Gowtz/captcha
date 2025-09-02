# GateKeeper CDN

A JavaScript library for behavior tracking and bot protection, built with Vite and TypeScript.

## Features

- 🚀 Fast development with Vite
- 📦 Multiple output formats (ES modules, UMD)
- 🔧 TypeScript support
- 🎯 Tree-shaking optimized
- 📱 Modern browser support

## Development

### Prerequisites

- Node.js 16+ 
- npm or yarn

### Setup

```bash
npm install
```

### Development Server

Start the development server with hot reload:

```bash
npm run dev
```

This will start Vite's dev server at `http://localhost:5173`

### Building

Build the library for production:

```bash
npm run build
```

This generates:
- `dist/gatekeeper.es.js` - ES module format
- `dist/gatekeeper.umd.js` - UMD format (for CDN/browser)
- Source maps for debugging

### Type Checking

Run TypeScript type checking:

```bash
npm run type-check
```

## Usage

### ES Modules

```javascript
import gateKeeper from 'gatekeeper-cdn';

// Wait for GateKeeper to be ready
gateKeeper.ready(() => {
  // GateKeeper is now ready to use
  console.log('GateKeeper is ready!');
});

// Example usage
gateKeeper.ready(async () => {
  try {
    const token = await gateKeeper.execute('your-site-key', {
      action: 'submit'
    });
    console.log('Verification token:', token);
  } catch (error) {
    console.error('Verification failed:', error);
  }
});
```

### UMD (CDN/Browser)

```html
<script src="dist/gatekeeper.umd.js"></script>
<script>
  // Wait for GateKeeper to be ready
  gateKeeper.ready(() => {
    // GateKeeper is now ready to use
    console.log('GateKeeper is ready!');
  });
  
  // Example usage
  gateKeeper.ready(async () => {
    try {
      const token = await gateKeeper.execute('your-site-key', {
        action: 'submit'
      });
      console.log('Verification token:', token);
    } catch (error) {
      console.error('Verification failed:', error);
    }
  });
</script>
```

### NPM Package

```bash
npm install gatekeeper-cdn
```

## Project Structure

```
├── src/
│   ├── gatekeeper.ts      # Main library entry point
│   ├── behavior-tracker.ts # Behavior tracking logic
│   └── types.ts           # TypeScript type definitions
├── dist/                  # Built files
├── vite.config.ts         # Vite configuration
├── tsconfig.json          # TypeScript configuration
└── package.json           # Package configuration
```

## Migration from Webpack

This project was migrated from Webpack to Vite for:

- ⚡ Faster development builds
- 🔧 Simpler configuration
- 📦 Better tree-shaking
- 🎯 Modern ES modules support

## License

MIT
