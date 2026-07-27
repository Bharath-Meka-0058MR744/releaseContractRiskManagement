# Quick Start: Package and Folder Creation

## 🚀 New Feature Overview

The deployer now automatically creates packages and folders for you! No more manual setup in webMethods UI.

## 📋 Quick Steps

### First Time Deployment

1. **Run the script**
   ```bash
   ./interactive-deploy.sh
   ```

2. **Select option 2** (Generate Flow from FSL)

3. **Choose your file**
   ```
   Enter flow file path: myService.flow
   ```

4. **Package/Folder Setup** (NEW!)
   ```
   Choose how to configure package and folder:
     1. Create new package and folder
     2. Use existing package and folder
   
   Select option [1-2]: 1
   ```

5. **Enter names**
   ```
   Enter package name: MyPackage
   Enter folder name: myServices
   ```

6. **Confirm and deploy**
   - Script creates package
   - Script activates package
   - Script creates folder
   - Your service is deployed!

## 🎯 Common Use Cases

### Use Case 1: Brand New Project
```bash
# You want to create a new package for your project
./interactive-deploy.sh
→ Select option 2
→ Choose "Create new" (option 1)
→ Enter: ProjectPackage
→ Enter: services
→ Deploy your flow
```

### Use Case 2: Add to Existing Package
```bash
# You already have a package but need a new folder
./interactive-deploy.sh
→ Select option 2
→ Choose "Create new" (option 1)
→ Enter: ExistingPackage (script will skip creation)
→ Enter: newFolder (script will create this)
→ Deploy your flow
```

### Use Case 3: Use Existing Setup
```bash
# Package and folder already exist
./interactive-deploy.sh
→ Select option 2
→ Choose "Use existing" (option 2)
→ Enter: ExistingPackage
→ Enter: existingFolder
→ Deploy your flow
```

### Use Case 4: Bulk Deployment
```bash
# Deploy multiple flows to a new package
./interactive-deploy.sh
→ Select bulk deployment option
→ Choose "Create new" (option 1)
→ Enter: BulkPackage
→ Enter: bulkServices
→ All flows deployed to BulkPackage:bulkServices
```

## ⚡ What Happens Behind the Scenes

When you choose "Create new":

1. ✅ Script checks if package exists
2. ✅ Creates package if needed
3. ✅ Activates the package
4. ✅ Creates folder inside package
5. ✅ Deploys your service

## 🎨 What You'll See

### Success Output
```
ℹ Creating package: MyPackage
✓ Package created: MyPackage
ℹ Activating package: MyPackage
✓ Package activated: MyPackage
ℹ Creating folder: myServices in package: MyPackage
✓ Folder created: myServices
✓ Package and folder setup complete
```

### If Package Already Exists
```
ℹ Package MyPackage already exists, skipping creation
ℹ Creating folder: myServices in package: MyPackage
✓ Folder created: myServices
✓ Package and folder setup complete
```

## 🔧 Troubleshooting

### "Permission denied"
→ Your user needs Developer or Administrator role in webMethods

### "Package creation failed"
→ Check if package name is valid (no special characters)
→ Verify webMethods IS is running

### "Folder already exists"
→ Script will ask if you want to continue
→ Choose Yes to deploy to existing folder

## 💡 Pro Tips

1. **Use descriptive names**: `CustomerServices` instead of `pkg1`
2. **Organize by domain**: `OrderManagement`, `InventoryServices`
3. **Consistent naming**: Use same pattern across projects
4. **Test first**: Use "Use existing" option to test with existing setup

## 📚 API Endpoints Used

The script uses these webMethods APIs:
- `wm.server.packages:packageCreate` - Creates package
- `wm.server.packages:packageActivate` - Activates package
- `wm.server.ns:makeNode` - Creates folder

## 🆘 Need Help?

- Check `README.md` for detailed documentation
- Check `CHANGES.md` for implementation details
- Run `./interactive-deploy.sh` and follow the prompts
- All operations have confirmation steps - you can always cancel

## ✨ Benefits

- ⏱️ **Saves Time**: No manual UI navigation
- 🎯 **Reduces Errors**: Automated, consistent process
- 🔄 **Repeatable**: Same process every time
- 📝 **Documented**: Clear feedback at each step
- 🚀 **Faster Deployment**: From code to deployed in minutes

---

**Happy Deploying! 🎉**