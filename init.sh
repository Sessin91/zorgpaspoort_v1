#!/bin/bash

# Het ZorgPaspoort - Development Environment Setup Script
# This script sets up and runs the development environment for the Universal Competence Ledger

set -e

echo "=================================================="
echo "  Het ZorgPaspoort - Development Setup"
echo "  Universal Competence Ledger (UCL)"
echo "=================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check for required tools
check_requirements() {
    echo -e "\n${YELLOW}Checking requirements...${NC}"

    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}Node.js is not installed. Please install Node.js 18+ first.${NC}"
        exit 1
    fi
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo -e "${RED}Node.js version 18+ required. Found: $(node -v)${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ Node.js $(node -v)${NC}"

    # Check npm
    if ! command -v npm &> /dev/null; then
        echo -e "${RED}npm is not installed.${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ npm $(npm -v)${NC}"

    # Check Docker
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}Docker is not installed. Please install Docker first.${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ Docker $(docker --version | cut -d' ' -f3 | tr -d ',')${NC}"

    # Check Docker Compose
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        echo -e "${RED}Docker Compose is not installed.${NC}"
        exit 1
    fi
    echo -e "${GREEN}✓ Docker Compose available${NC}"
}

# Create environment file if not exists
setup_env() {
    echo -e "\n${YELLOW}Setting up environment...${NC}"

    if [ ! -f .env ]; then
        cat > .env << 'EOF'
# Database Configuration
DB_USER=zorgpaspoort
DB_PASSWORD=zorgpaspoort_dev_password_2024
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=zorgpaspoort_db

# pgAdmin Configuration
PGADMIN_DEFAULT_EMAIL=admin@zorgpaspoort.nl
PGADMIN_PASSWORD=admin_dev_password

# JWT Configuration
JWT_SECRET=zorgpaspoort_jwt_secret_dev_key_change_in_production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# API Configuration
API_PORT=3000
API_PREFIX=/api/v1

# Frontend Configuration
VITE_API_URL=http://localhost:3000/api/v1
VITE_WS_URL=ws://localhost:3000

# File Upload Limits
MAX_FILE_SIZE_MB=10
ALLOWED_FILE_TYPES=application/pdf,image/jpeg,image/png

# Rate Limiting
RATE_LIMIT_TTL=60
RATE_LIMIT_MAX=100
AUTH_RATE_LIMIT_MAX=10
UPLOAD_RATE_LIMIT_MAX=10
EOF
        echo -e "${GREEN}✓ Created .env file${NC}"
    else
        echo -e "${GREEN}✓ .env file already exists${NC}"
    fi
}

# Install dependencies
install_dependencies() {
    echo -e "\n${YELLOW}Installing dependencies...${NC}"

    # Install root dependencies (for monorepo tooling)
    if [ -f package.json ]; then
        npm install
        echo -e "${GREEN}✓ Root dependencies installed${NC}"
    fi

    # Install API dependencies
    if [ -d apps/api ]; then
        echo "Installing API dependencies..."
        cd apps/api
        npm install
        cd ../..
        echo -e "${GREEN}✓ API dependencies installed${NC}"
    fi

    # Install Web Dashboard dependencies
    if [ -d apps/web ]; then
        echo "Installing Web Dashboard dependencies..."
        cd apps/web
        npm install
        cd ../..
        echo -e "${GREEN}✓ Web Dashboard dependencies installed${NC}"
    fi
}

# Start Docker services
start_docker_services() {
    echo -e "\n${YELLOW}Starting Docker services...${NC}"

    if [ -f docker-compose.yml ]; then
        docker-compose up -d postgres pgadmin

        # Wait for PostgreSQL to be ready
        echo "Waiting for PostgreSQL to be ready..."
        sleep 5

        MAX_ATTEMPTS=30
        ATTEMPT=0
        while ! docker-compose exec -T postgres pg_isready -U $DB_USER -d $DATABASE_NAME &> /dev/null; do
            ATTEMPT=$((ATTEMPT + 1))
            if [ $ATTEMPT -ge $MAX_ATTEMPTS ]; then
                echo -e "${RED}PostgreSQL failed to start after $MAX_ATTEMPTS attempts${NC}"
                exit 1
            fi
            echo "Waiting for PostgreSQL... (attempt $ATTEMPT/$MAX_ATTEMPTS)"
            sleep 2
        done

        echo -e "${GREEN}✓ PostgreSQL is ready${NC}"
        echo -e "${GREEN}✓ pgAdmin is running${NC}"
    else
        echo -e "${YELLOW}No docker-compose.yml found. Skipping Docker services.${NC}"
    fi
}

# Run database migrations
run_migrations() {
    echo -e "\n${YELLOW}Running database migrations...${NC}"

    if [ -d apps/api ]; then
        cd apps/api
        if [ -f package.json ] && grep -q "migration:run" package.json; then
            npm run migration:run
            echo -e "${GREEN}✓ Migrations completed${NC}"
        else
            echo -e "${YELLOW}No migration script found. Skipping migrations.${NC}"
        fi
        cd ../..
    fi
}

# Start the API server
start_api() {
    echo -e "\n${YELLOW}Starting API server...${NC}"

    if [ -d apps/api ]; then
        cd apps/api
        npm run start:dev &
        API_PID=$!
        cd ../..
        echo -e "${GREEN}✓ API server starting on http://localhost:3000${NC}"
        echo "API PID: $API_PID"
    fi
}

# Start the Web Dashboard
start_web() {
    echo -e "\n${YELLOW}Starting Web Dashboard...${NC}"

    if [ -d apps/web ]; then
        cd apps/web
        npm run dev &
        WEB_PID=$!
        cd ../..
        echo -e "${GREEN}✓ Web Dashboard starting on http://localhost:5173${NC}"
        echo "Web PID: $WEB_PID"
    fi
}

# Print helpful information
print_info() {
    echo -e "\n=================================================="
    echo -e "${GREEN}Development environment is ready!${NC}"
    echo "=================================================="
    echo ""
    echo "Available services:"
    echo "  - API Server:      http://localhost:3000"
    echo "  - API Docs:        http://localhost:3000/api/docs"
    echo "  - Web Dashboard:   http://localhost:5173"
    echo "  - pgAdmin:         http://localhost:5050"
    echo "    Email: admin@zorgpaspoort.nl"
    echo "    Password: (see .env PGADMIN_PASSWORD)"
    echo ""
    echo "Database connection:"
    echo "  Host: localhost"
    echo "  Port: 5432"
    echo "  Database: zorgpaspoort_db"
    echo "  User: zorgpaspoort"
    echo ""
    echo "Useful commands:"
    echo "  npm run dev          - Start all services"
    echo "  npm run test         - Run tests"
    echo "  npm run lint         - Run linter"
    echo "  npm run build        - Build for production"
    echo "  docker-compose down  - Stop Docker services"
    echo ""
    echo "To stop all services: Ctrl+C or run ./stop.sh"
    echo "=================================================="
}

# Main execution
main() {
    # Navigate to project root
    SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
    cd "$SCRIPT_DIR"

    check_requirements
    setup_env
    install_dependencies
    start_docker_services
    run_migrations

    # Ask if user wants to start dev servers
    read -p "Do you want to start the development servers? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        start_api
        start_web
        print_info

        # Keep script running to maintain background processes
        echo -e "\n${YELLOW}Press Ctrl+C to stop all services${NC}"
        wait
    else
        print_info
        echo -e "\n${YELLOW}Run 'npm run dev' to start development servers${NC}"
    fi
}

# Handle script arguments
case "${1:-}" in
    --docker-only)
        check_requirements
        setup_env
        start_docker_services
        print_info
        ;;
    --deps-only)
        check_requirements
        install_dependencies
        ;;
    --help)
        echo "Usage: ./init.sh [OPTION]"
        echo ""
        echo "Options:"
        echo "  --docker-only   Only start Docker services (PostgreSQL, pgAdmin)"
        echo "  --deps-only     Only install dependencies"
        echo "  --help          Show this help message"
        echo ""
        echo "Without options, runs full setup including optional dev server start."
        ;;
    *)
        main
        ;;
esac
