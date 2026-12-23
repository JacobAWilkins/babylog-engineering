#!/bin/bash
# Run tests with proper configuration
cd "$(dirname "$0")"
NODE_OPTIONS=--experimental-vm-modules npx jest --no-coverage --passWithNoTests
