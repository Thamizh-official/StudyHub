===================================================
StudyHub - Online Student Learning Management Platform
===================================================

This project consists of a React/Vite frontend and an Express/Node backend.

---------------------------------------------------
HOW TO RUN THIS ON A NEW PC:
---------------------------------------------------

STEP 1: Install Node.js
- Open the "Installers" folder on your pendrive.
- Double-click "node-v20.12.2-x64.msi" to install Node.js.
- Complete the installation using default options.

STEP 2: Run Setup
- Double-click the "setup_and_run.bat" file in this folder.
- This will automatically:
  1. Install all dependencies recursively (in both backend/ and frontend/)
  2. Create a desktop shortcut named "StudyHub"
  3. Start the backend and frontend dev servers concurrently in minimized windows
  4. Automatically open your web browser to http://localhost:5173/

---------------------------------------------------
NOTE FOR PENDRIVE TRANSFERS:
---------------------------------------------------
- DO NOT copy the "node_modules" folders when transferring (both in backend/ and frontend/). They contain platform-specific packages and are very large.
- The "setup_and_run.bat" script will automatically rebuild all "node_modules" on the new PC in one click!
