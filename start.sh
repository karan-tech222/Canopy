#!/bin/bash

echo "Starting Investor Allocation Proration System..."
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed or not in PATH"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "Error: npm is not installed or not in PATH"
    exit 1
fi

echo "Node.js and npm are installed."
echo ""

# Install backend dependencies if needed
echo "Checking backend dependencies..."
cd backend
if [ ! -d "node_modules" ]; then
    echo "Installing backend dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "Error: Failed to install backend dependencies"
        cd ..
        exit 1
    fi
else
    echo "Backend dependencies already installed."
fi
cd ..

# Install frontend dependencies if needed
echo "Checking frontend dependencies..."
cd frontend
if [ ! -d "node_modules" ]; then
    echo "Installing frontend dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "Error: Failed to install frontend dependencies"
        cd ..
        exit 1
    fi
else
    echo "Frontend dependencies already installed."
fi
cd ..

echo ""
echo "========================================"
echo "Starting Backend Server (Port 3001)..."
echo "========================================"
echo ""

# Start backend in background
cd backend
npm start &
BACKEND_PID=$!
cd ..

# Wait for backend to be ready
echo "Waiting for backend server to start..."
echo "(This may take a few seconds on first run)"
sleep 8
echo "Backend should be ready now!"

echo ""
echo "========================================"
echo "Starting Frontend (Port 3000)..."
echo "========================================"
echo ""

# Start frontend in background
cd frontend
npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================================"
echo "Both servers are starting..."
echo "========================================"
echo ""
echo "Backend:  http://localhost:3001"
echo "Frontend: http://localhost:3000"
echo ""
echo "The frontend will automatically open in your browser."
echo ""
echo "To stop both servers, press Ctrl+C"
echo ""

# Wait for both processes
wait $BACKEND_PID $FRONTEND_PID
