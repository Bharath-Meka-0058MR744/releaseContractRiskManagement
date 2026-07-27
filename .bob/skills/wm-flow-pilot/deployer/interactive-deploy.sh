#!/bin/bash

# ═══════════════════════════════════════════════════════════════════════════════
# Designer DSL - Interactive Deployment Script
# ═══════════════════════════════════════════════════════════════════════════════
# Interactive deployment script for webMethods Designer DSL
# Provides step-by-step wizards for validating and deploying Flow Service DSL files
# ═══════════════════════════════════════════════════════════════════════════════

# Configuration file
CONFIG_FILE=".deployment-credentials.conf"
API_PATH="/rad/wm.dsl.api:fslRAD"

# Variables to be loaded from config
BASE_URL=""
USERNAME=""
PASSWORD=""

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m' # No Color

# ═══════════════════════════════════════════════════════════════════════════════
# UTILITY FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

print_step() {
    echo -e "\n${CYAN}▶${NC} ${BOLD}$1${NC}"
}

print_success() {
    echo -e "${GREEN}✓${NC} $1"
}

print_error() {
    echo -e "${RED}✗${NC} $1"
}

print_info() {
    echo -e "${BLUE}ℹ${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}⚠${NC} $1"
}

# ═══════════════════════════════════════════════════════════════════════════════
# CONFIGURATION MANAGEMENT
# ═══════════════════════════════════════════════════════════════════════════════

# Create configuration file
create_config() {
    clear
    echo -e "${CYAN}════════════════════════════════════════${NC}"
    echo -e "${BOLD}  Configuration Setup${NC}"
    echo -e "${CYAN}════════════════════════════════════════${NC}\n"
    
    print_info "This wizard will help you create a configuration file"
    print_warning "Your credentials will be stored in: ${BOLD}$CONFIG_FILE${NC}"
    echo ""
    
    # Get server URL
    print_step "Step 1: Server Configuration"
    read -p "Enter webMethods server URL [http://localhost:5555]: " input_url
    BASE_URL=${input_url:-http://localhost:5555}
    print_success "Server URL: $BASE_URL"
    
    # Get username
    echo ""
    print_step "Step 2: Authentication"
    read -p "Enter username [Administrator]: " input_user
    USERNAME=${input_user:-Administrator}
    print_success "Username: $USERNAME"
    
    # Get password (hidden input)
    read -s -p "Enter password: " input_pass
    PASSWORD=$input_pass
    echo ""
    print_success "Password: ********"
    
    # Confirm
    echo ""
    print_step "Step 3: Review Configuration"
    echo -e "  Server:   ${BOLD}$BASE_URL${NC}"
    echo -e "  Username: ${BOLD}$USERNAME${NC}"
    echo -e "  Password: ${BOLD}********${NC}"
    echo ""
    
    read -p "Save this configuration? [Y/n]: " confirm
    confirm=${confirm:-Y}
    
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
        print_warning "Configuration cancelled"
        return 1
    fi
    
    # Save to file
    cat > "$CONFIG_FILE" <<EOF
# webMethods Server Configuration
# Generated on $(date)
BASE_URL="$BASE_URL"
USERNAME="$USERNAME"
PASSWORD="$PASSWORD"
EOF
    
    # Set file permissions to be readable only by owner
    chmod 600 "$CONFIG_FILE"
    
    echo ""
    print_success "Configuration saved to: ${BOLD}$CONFIG_FILE${NC}"
    print_warning "Keep this file secure! (permissions set to 600)"
    
    return 0
}

# Load configuration from file
load_config() {
    if [ ! -f "$CONFIG_FILE" ]; then
        return 1
    fi
    
    # Source the configuration file
    source "$CONFIG_FILE"
    
    # Validate required variables
    if [ -z "$BASE_URL" ] || [ -z "$USERNAME" ] || [ -z "$PASSWORD" ]; then
        print_error "Invalid configuration file"
        return 1
    fi
    
    return 0
}

# Check if configuration exists and is valid
check_config() {
    if ! load_config; then
        clear
        print_warning "Configuration file not found or invalid"
        echo ""
        print_info "You need to set up your server credentials first"
        echo ""
        
        if create_config; then
            echo ""
            read -p "Press Enter to continue..."
            return 0
        else
            return 1
        fi
    fi
    return 0
}

# ═══════════════════════════════════════════════════════════════════════════════
# PACKAGE AND FOLDER MANAGEMENT
# ═══════════════════════════════════════════════════════════════════════════════

# Create a package on webMethods server
create_package() {
    local package_name="$1"
    
    print_info "Creating package: ${BOLD}${package_name}${NC}"
    
    local response=$(curl -s -X GET "${BASE_URL}/invoke/wm.server.packages:packageCreate?package=${package_name}" \
        -u "${USERNAME}:${PASSWORD}")
    
    if echo "$response" | grep -q '"message"'; then
        # Check if it's an error or success message
        if echo "$response" | grep -qi 'error\|failed\|cannot'; then
            print_error "Package creation failed"
            echo "$response" | jq '.' 2>/dev/null || echo "$response"
            return 1
        fi
    fi
    
    print_success "Package created: ${package_name}"
    return 0
}

# Activate a package
activate_package() {
    local package_name="$1"
    
    print_info "Activating package: ${BOLD}${package_name}${NC}"
    
    local response=$(curl -s -X GET "${BASE_URL}/invoke/wm.server.packages:packageActivate?package=${package_name}" \
        -u "${USERNAME}:${PASSWORD}")
    
    if echo "$response" | grep -qi 'error\|failed'; then
        print_error "Package activation failed"
        echo "$response" | jq '.' 2>/dev/null || echo "$response"
        return 1
    fi
    
    print_success "Package activated: ${package_name}"
    return 0
}

# Create a folder inside a package
create_folder() {
    local folder_name="$1"
    local package_name="$2"
    
    print_info "Creating folder: ${BOLD}${folder_name}${NC} in package: ${BOLD}${package_name}${NC}"
    
    local response=$(curl -s -X POST "${BASE_URL}/invoke/wm.server.ns:makeNode" \
        -H "Content-Type: application/json" \
        -u "${USERNAME}:${PASSWORD}" \
        -d "{\"node_nsName\":\"${folder_name}\",\"node_pkg\":\"${package_name}\",\"node_type\":\"interface\"}")
    
    if echo "$response" | grep -qi 'error\|failed'; then
        print_error "Folder creation failed"
        echo "$response" | jq '.' 2>/dev/null || echo "$response"
        return 1
    fi
    
    print_success "Folder created: ${folder_name}"
    return 0
}

# Check if a package exists
check_package_exists() {
    local package_name="$1"
    
    local response=$(curl -s -X GET "${BASE_URL}/invoke/wm.server.packages:packageList" \
        -u "${USERNAME}:${PASSWORD}")
    
    if echo "$response" | grep -q "\"${package_name}\""; then
        return 0  # Package exists
    else
        return 1  # Package doesn't exist
    fi
}

# Setup package and folder with user interaction
setup_package_and_folder() {
    local default_package="${1:-Default}"
    local default_folder="${2:-test}"
    
    echo ""
    print_step "Package and Folder Setup"
    echo -e "${BLUE}ℹ${NC} Choose how to configure package and folder:"
    echo "  1. Create new package and folder"
    echo "  2. Use existing package and folder"
    echo ""
    
    read -p "Select option [1-2]: " setup_choice
    
    case $setup_choice in
        1)
            # Create new package and folder
            echo ""
            print_info "Creating new package and folder"
            echo ""
            
            # Get package name
            read -p "Enter package name [${default_package}]: " package_name
            package_name=${package_name:-$default_package}
            
            # Get folder name
            read -p "Enter folder name [${default_folder}]: " folder_name
            folder_name=${folder_name:-$default_folder}
            
            echo ""
            print_info "Configuration:"
            echo -e "  Package: ${BOLD}${package_name}${NC}"
            echo -e "  Folder:  ${BOLD}${folder_name}${NC}"
            echo ""
            
            read -p "Proceed with creation? [Y/n]: " confirm
            confirm=${confirm:-Y}
            
            if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
                print_warning "Setup cancelled"
                return 1
            fi
            
            echo ""
            
            # Check if package exists
            if check_package_exists "$package_name"; then
                print_info "Package ${BOLD}${package_name}${NC} already exists, skipping creation"
            else
                # Create and activate package
                if ! create_package "$package_name"; then
                    print_error "Failed to create package"
                    return 1
                fi
                
                if ! activate_package "$package_name"; then
                    print_warning "Package created but activation failed"
                    print_info "You may need to activate it manually"
                fi
            fi
            
            # Create folder
            if ! create_folder "$folder_name" "$package_name"; then
                print_warning "Folder creation failed"
                print_info "Folder may already exist or there was an error"
                echo ""
                read -p "Continue anyway? [Y/n]: " continue_choice
                continue_choice=${continue_choice:-Y}
                if [[ ! "$continue_choice" =~ ^[Yy]$ ]]; then
                    return 1
                fi
            fi
            
            echo ""
            print_success "Package and folder setup complete"
            ;;
            
        2)
            # Use existing package and folder
            echo ""
            print_info "Using existing package and folder"
            echo ""
            
            # Get package name
            read -p "Enter existing package name [${default_package}]: " package_name
            package_name=${package_name:-$default_package}
            
            # Get folder name
            read -p "Enter existing folder name [${default_folder}]: " folder_name
            folder_name=${folder_name:-$default_folder}
            
            echo ""
            print_success "Will use: ${BOLD}${package_name}:${folder_name}${NC}"
            ;;
            
        *)
            print_error "Invalid option"
            return 1
            ;;
    esac
    
    # Export values for use by calling function
    echo "${package_name}|${folder_name}"
    return 0
}

# ═══════════════════════════════════════════════════════════════════════════════
# CORE FUNCTIONS
# ═══════════════════════════════════════════════════════════════════════════════

# Function 1: Validate FSL
validate_fsl() {
    local flow_file="${1:-branchAsIf.flow}"
    
    print_step "Validating FSL from file: ${flow_file}"
    
    if [ ! -f "$flow_file" ]; then
        print_error "File not found: $flow_file"
        return 1
    fi
    
    local response=$(jq -Rs '{fslText: .}' "$flow_file" | \
    curl -s -X POST "${BASE_URL}${API_PATH}/validate" \
        -u "${USERNAME}:${PASSWORD}" \
        -H "Content-Type: application/json" \
        -d @-)
    
    if echo "$response" | grep -q '"isValid":true'; then
        print_success "Validation successful"
        echo "$response" | jq '.'
    else
        print_error "Validation failed"
        echo "$response" | jq '.'
        return 1
    fi
    
    echo -e "\n${GREEN}Validation complete${NC}\n"
}

# Function 2: Generate Flow from FSL
generate_flow() {
    local flow_file="${1:-branchAsIf.flow}"
    local package_name="${2:-Default}"
    local service_name="${3:-test:branchAsIF}"
    
    print_step "Generating Flow from FSL file: ${flow_file}"
    print_info "Package: ${package_name}, Service: ${service_name}"
    
    if [ ! -f "$flow_file" ]; then
        print_error "File not found: $flow_file"
        return 1
    fi
    
    local response=$(jq -Rs "{packageName:\"${package_name}\",serviceName:\"${service_name}\", fslText: .}" "$flow_file" | \
    curl -s -X POST "${BASE_URL}${API_PATH}/generateFlow" \
        -u "${USERNAME}:${PASSWORD}" \
        -H "Content-Type: application/json" \
        -d @-)
    
    if echo "$response" | grep -q '"error"'; then
        print_error "Flow generation failed"
        echo "$response" | jq '.'
        return 1
    else
        print_success "Flow generated successfully"
        echo "$response" | jq '.'
    fi
    
    echo -e "\n${GREEN}Flow generation complete${NC}\n"
}

# Function 3: Generate FSL from Service (JSON format)
generate_fsl_json() {
    local service_name="${1:-test:branchAsIF}"
    
    print_step "Generating FSL for service: ${service_name} (JSON format)"
    
    curl -X POST "${BASE_URL}${API_PATH}/generateFSL" \
        -u "${USERNAME}:${PASSWORD}" \
        -H "Content-Type: application/json" \
        -d "{\"serviceName\":\"${service_name}\"}"
    
    echo -e "\n${GREEN}FSL generation complete${NC}\n"
}

# Function 4: Generate FSL from Service (formatted output)
generate_fsl_formatted() {
    local service_name="${1:-test:branchAsIF}"
    
    print_step "Generating FSL for service: ${service_name} (formatted)"
    
    curl -X POST "${BASE_URL}${API_PATH}/generateFSL" \
        -u "${USERNAME}:${PASSWORD}" \
        -H "Content-Type: application/json" \
        --data "{\"serviceName\":\"${service_name}\"}" | \
    jq -r '.fslText' | \
    sed -e 's/\\"/"/g' -e 's/\\n/\n/g'
    
    echo -e "\n${GREEN}FSL generation complete${NC}\n"
}

# Function 5: Bulk Generate Flow from FSL files
bulk_generate_flow() {
    local package_name="${1:-Default}"
    local folder_inside_package="${2:-test}"
    local flow_dir="${3:-.}"
    
    print_step "Bulk generating flows from directory: ${flow_dir}"
    print_info "Package: ${package_name}, Folder: ${folder_inside_package}"
    echo ""
    
    # Find all .flow files in the specified directory
    local flow_files=($(find "$flow_dir" -maxdepth 1 -name "*.flow" -type f))
    
    if [ ${#flow_files[@]} -eq 0 ]; then
        print_warning "No .flow files found in ${flow_dir}"
        return 1
    fi
    
    print_success "Found ${#flow_files[@]} .flow file(s)"
    echo ""
    
    # Ask for confirmation before proceeding
    read -p "Proceed with deployment? [Y/n]: " confirm
    confirm=${confirm:-Y}
    
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
        print_warning "Deployment cancelled"
        return 1
    fi
    
    echo ""
    local success_count=0
    local fail_count=0
    local failed_files=()
    
    for i in "${!flow_files[@]}"; do
        local flow_file="${flow_files[$i]}"
        local filename=$(basename "$flow_file")
        local service_base="${filename%.flow}"
        local service_name="${folder_inside_package}:${service_base}"
        
        echo -e "${BLUE}[$((i+1))/${#flow_files[@]}]${NC} Processing: ${BOLD}${filename}${NC}"
        echo -e "  → Service: ${service_name}"
        
        # Generate flow
        local response=$(jq -Rs "{packageName:\"${package_name}\",serviceName:\"${service_name}\", fslText: .}" "$flow_file" | \
        curl -s -X POST "${BASE_URL}${API_PATH}/generateFlow" \
            -u "${USERNAME}:${PASSWORD}" \
            -H "Content-Type: application/json" \
            -d @-)
        
        # Check if successful
        if echo "$response" | grep -q '"error"'; then
            print_error "Failed"
            echo "$response" | jq '.' 2>/dev/null || echo "$response"
            ((fail_count++))
            failed_files+=("$filename")
        else
            print_success "Success"
            ((success_count++))
        fi
        echo ""
    done
    
    echo -e "${CYAN}════════════════════════════════════════${NC}"
    echo -e "${BOLD}Deployment Summary:${NC}"
    echo -e "  ${GREEN}✓${NC} Successful: ${BOLD}${success_count}${NC}"
    echo -e "  ${RED}✗${NC} Failed: ${BOLD}${fail_count}${NC}"
    
    if [ $fail_count -gt 0 ]; then
        echo -e "\n${BOLD}Failed files:${NC}"
        for file in "${failed_files[@]}"; do
            echo -e "  ${RED}•${NC} $file"
        done
    fi
    
    echo -e "${CYAN}════════════════════════════════════════${NC}\n"
}

# ═══════════════════════════════════════════════════════════════════════════════
# INTERACTIVE DEPLOYMENT WIZARDS
# ═══════════════════════════════════════════════════════════════════════════════

# Interactive wizard for validate
wizard_validate() {
    clear
    echo -e "${CYAN}════════════════════════════════════════${NC}"
    echo -e "${BOLD}  Step-by-Step: Validate FSL${NC}"
    echo -e "${CYAN}════════════════════════════════════════${NC}\n"
    
    print_info "This wizard will help you validate a .flow file"
    echo ""
    
    # Step 1: File selection
    print_step "Step 1: Select File"
    read -p "Enter flow file path [branchAsIf.flow]: " flow_file
    flow_file=${flow_file:-branchAsIf.flow}
    
    if [ ! -f "$flow_file" ]; then
        print_error "File not found: $flow_file"
        return 1
    fi
    
    print_success "File found: $flow_file"
    
    # Step 2: Confirm
    echo ""
    print_step "Step 2: Confirm"
    print_info "Ready to validate: ${BOLD}$flow_file${NC}"
    read -p "Proceed? [Y/n]: " confirm
    confirm=${confirm:-Y}
    
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
        print_warning "Validation cancelled"
        return 1
    fi
    
    # Step 3: Validate
    echo ""
    print_step "Step 3: Validating..."
    validate_fsl "$flow_file"
}

# Interactive wizard for generate flow
wizard_generate_flow() {
    clear
    echo -e "${CYAN}════════════════════════════════════════${NC}"
    echo -e "${BOLD}  Step-by-Step: Generate Flow${NC}"
    echo -e "${CYAN}════════════════════════════════════════${NC}\n"
    
    print_info "This wizard will help you deploy a .flow file to webMethods"
    echo ""
    
    # Step 1: File selection
    print_step "Step 1: Select File"
    read -p "Enter flow file path [branchAsIf.flow]: " flow_file
    flow_file=${flow_file:-branchAsIf.flow}
    
    if [ ! -f "$flow_file" ]; then
        print_error "File not found: $flow_file"
        return 1
    fi
    
    print_success "File found: $flow_file"
    
    # Step 2: Package and Folder Setup
    echo ""
    print_step "Step 2: Package and Folder Setup"
    local setup_result=$(setup_package_and_folder "Default" "test")
    
    if [ $? -ne 0 ]; then
        print_error "Package/folder setup failed"
        return 1
    fi
    
    # Parse the result (format: package_name|folder_name)
    local package_name=$(echo "$setup_result" | cut -d'|' -f1)
    local folder_name=$(echo "$setup_result" | cut -d'|' -f2)
    
    # Step 3: Service name
    echo ""
    print_step "Step 3: Configure Service Name"
    local filename=$(basename "$flow_file")
    local service_base="${filename%.flow}"
    local default_service="${folder_name}:${service_base}"
    read -p "Enter service name [${default_service}]: " service_name
    service_name=${service_name:-$default_service}
    print_success "Service: $service_name"
    
    # Step 4: Review and confirm
    echo ""
    print_step "Step 4: Review Configuration"
    echo -e "  File:    ${BOLD}$flow_file${NC}"
    echo -e "  Package: ${BOLD}$package_name${NC}"
    echo -e "  Service: ${BOLD}$service_name${NC}"
    echo -e "  Server:  ${BOLD}$BASE_URL${NC}"
    echo ""
    read -p "Proceed with deployment? [Y/n]: " confirm
    confirm=${confirm:-Y}
    
    if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
        print_warning "Deployment cancelled"
        return 1
    fi
    
    # Step 5: Deploy
    echo ""
    print_step "Step 5: Deploying..."
    generate_flow "$flow_file" "$package_name" "$service_name"
}

# Interactive wizard for bulk deployment
wizard_bulk_deploy() {
    clear
    echo -e "${CYAN}════════════════════════════════════════${NC}"
    echo -e "${BOLD}  Step-by-Step: Bulk Deployment${NC}"
    echo -e "${CYAN}════════════════════════════════════════${NC}\n"
    
    print_info "This wizard will help you deploy multiple .flow files"
    echo ""
    
    # Step 1: Directory selection
    print_step "Step 1: Select Directory"
    read -p "Enter directory containing .flow files [.]: " flow_dir
    flow_dir=${flow_dir:-.}
    
    if [ ! -d "$flow_dir" ]; then
        print_error "Directory not found: $flow_dir"
        return 1
    fi
    
    # Count files
    local file_count=$(find "$flow_dir" -maxdepth 1 -name "*.flow" -type f | wc -l)
    print_success "Directory found: $flow_dir"
    print_info "Found ${BOLD}$file_count${NC} .flow file(s)"
    
    if [ $file_count -eq 0 ]; then
        print_warning "No .flow files found in directory"
        return 1
    fi
    
    # Step 2: Package and Folder Setup
    echo ""
    print_step "Step 2: Package and Folder Setup"
    local setup_result=$(setup_package_and_folder "Default" "test")
    
    if [ $? -ne 0 ]; then
        print_error "Package/folder setup failed"
        return 1
    fi
    
    # Parse the result (format: package_name|folder_name)
    local package_name=$(echo "$setup_result" | cut -d'|' -f1)
    local folder_name=$(echo "$setup_result" | cut -d'|' -f2)
    
    print_info "Services will be created as: ${BOLD}${folder_name}:<filename>${NC}"
    
    # Step 3: Review and confirm
    echo ""
    print_step "Step 3: Review Configuration"
    echo -e "  Directory: ${BOLD}$flow_dir${NC}"
    echo -e "  Files:     ${BOLD}$file_count${NC}"
    echo -e "  Package:   ${BOLD}$package_name${NC}"
    echo -e "  Folder:    ${BOLD}$folder_name${NC}"
    echo -e "  Server:    ${BOLD}$BASE_URL${NC}"
    echo ""
    
    # Step 4: Deploy
    print_step "Step 4: Deploying..."
    bulk_generate_flow "$package_name" "$folder_name" "$flow_dir"
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN MENU
# ═══════════════════════════════════════════════════════════════════════════════

show_menu() {
    echo "======================================"
    echo "FSL Interactive Deployment"
    echo "======================================"
    echo "1. Validate FSL"
    echo "2. Generate Flow from FSL"
    echo "3. Configure Credentials"
    echo "4. Exit"
    echo "======================================"
    if [ -f "$CONFIG_FILE" ]; then
        echo -e "${GREEN}✓${NC} Configuration loaded: ${BOLD}$BASE_URL${NC}"
    else
        echo -e "${YELLOW}⚠${NC} No configuration found"
    fi
    echo "======================================"
}

# ═══════════════════════════════════════════════════════════════════════════════
# MAIN EXECUTION
# ═══════════════════════════════════════════════════════════════════════════════

# Check configuration on startup
if [ $# -eq 0 ]; then
    # Interactive mode - check config first
    if ! check_config; then
        print_error "Configuration setup failed. Exiting."
        exit 1
    fi
    
    # Interactive mode with wizards
    while true; do
        clear
        show_menu
        read -p "Select an option (1-4): " choice
        
        case $choice in
            1)
                if ! load_config; then
                    print_error "Please configure credentials first (option 3)"
                    sleep 2
                    continue
                fi
                wizard_validate
                ;;
            2)
                if ! load_config; then
                    print_error "Please configure credentials first (option 3)"
                    sleep 2
                    continue
                fi
                wizard_generate_flow
                ;;
            3)
                create_config
                ;;
            4)
                clear
                print_success "Thank you for using FSL Interactive Deployment!"
                exit 0
                ;;
            *)
                print_error "Invalid option. Please try again."
                sleep 2
                continue
                ;;
        esac
        
        echo ""
        read -p "Press Enter to continue..."
    done
else
    # Command line mode - load config first
    if [ "$1" != "config" ] && ! load_config; then
        print_error "Configuration not found. Please run: $0 config"
        exit 1
    fi
    
    case "$1" in
        config)
            create_config
            ;;
        validate)
            validate_fsl "$2"
            ;;
        generate-flow)
            generate_flow "$2" "$3" "$4"
            ;;
        *)
            echo "Usage: $0 {config|validate|generate-flow} [arguments]"
            echo ""
            echo "First time setup:"
            echo "  $0 config                    - Configure server credentials"
            echo ""
            echo "Examples:"
            echo "  $0 validate branchAsIf.flow"
            echo "  $0 generate-flow branchAsIf.flow Default test:branchAsIF"
            echo ""
            echo "Or run without arguments for interactive wizard mode"
            exit 1
            ;;
    esac
fi

# Made with Bob
