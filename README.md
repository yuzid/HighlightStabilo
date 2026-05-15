# Highlight PDF

This repository contains a small PDF highlighting app with separate frontend and backend projects.

## Structure

- `pdf-client/`: React client application using `react-pdf-highlighter`.
- `pdf-server/`: Express backend that serves PDF files and stores highlight data as JSON.

## Run locally

1. Start the server:
   ```bash
   cd pdf-server
   npm install
   npx ts-node server.ts
   ```

2. Start the client:
   ```bash
   cd pdf-client
   npm install
   npm start
   ```

## Notes

- PDF files are served from `pdf-server/uploads`.
- Highlight data is stored in `pdf-server/data` as JSON files.
- The server listens on `http://localhost:3001` by default.
