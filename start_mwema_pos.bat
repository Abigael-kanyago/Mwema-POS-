@echo off
title MWEMA Flour Millers - POS & ERP System
echo ===================================================
echo     MWEMA FLOUR MILLERS - POS & MANAGEMENT SYSTEM
echo ===================================================
echo.
echo Starting server on http://localhost:5000...
start "" http://localhost:5000
node server/index.js
pause
