@description('Azure region for all resources')
param location string = resourceGroup().location

@description('Function App name for Company ETL functions')
param functionAppName string

@description('Logic App name for Company ETL orchestration')
param logicAppName string

@description('Key Vault name for secrets')
param keyVaultName string

@description('Service Bus namespace for dead-letter queue')
param serviceBusNamespace string

// --- Storage Account ---
resource storage 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: '${functionAppName}sa'
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
}

// --- App Service Plan (Consumption) ---
resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: '${functionAppName}-plan'
  location: location
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  kind: 'functionapp'
  properties: {
    reserved: true // Linux
  }
}

// --- Managed Identity ---
resource functionIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: '${functionAppName}-identity'
  location: location
}

// --- Function App ---
resource functionApp 'Microsoft.Web/sites@2023-12-01' = {
  name: functionAppName
  location: location
  kind: 'functionapp,linux'
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: {
      '${functionIdentity.id}': {}
    }
  }
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      linuxFxVersion: 'PYTHON|3.11'
      appSettings: [
        {
          name: 'AzureWebJobsStorage'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storage.name};EndpointSuffix=core.windows.net;AccountKey=${storage.listKeys().keys[0].value}'
        }
        {
          name: 'FUNCTIONS_EXTENSION_VERSION'
          value: '~4'
        }
        {
          name: 'FUNCTIONS_WORKER_RUNTIME'
          value: 'python'
        }
        {
          name: 'SNOWFLAKE_ACCOUNT'
          value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=snowflake-account)'
        }
        {
          name: 'SNOWFLAKE_USER'
          value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=snowflake-user)'
        }
        {
          name: 'SNOWFLAKE_PASSWORD'
          value: '@Microsoft.KeyVault(VaultName=${keyVaultName};SecretName=snowflake-password)'
        }
      ]
    }
  }
}

// --- Logic App (Standard) ---
resource logicApp 'Microsoft.Web/sites@2023-12-01' = {
  name: logicAppName
  location: location
  kind: 'functionapp,workflowapp'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlan.id
    siteConfig: {
      appSettings: [
        {
          name: 'AzureWebJobsStorage'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storage.name};EndpointSuffix=core.windows.net;AccountKey=${storage.listKeys().keys[0].value}'
        }
        {
          name: 'CompanyExtractFunctionUrl'
          value: 'https://${functionApp.properties.defaultHostName}/api/company-extract'
        }
        {
          name: 'CompanyTransformFunctionUrl'
          value: 'https://${functionApp.properties.defaultHostName}/api/company-transform'
        }
        {
          name: 'CompanyLoadFunctionUrl'
          value: 'https://${functionApp.properties.defaultHostName}/api/company-load'
        }
      ]
    }
  }
}

// --- Service Bus Dead Letter Queue ---
resource serviceBus 'Microsoft.ServiceBus/namespaces@2022-10-01-preview' = {
  name: serviceBusNamespace
  location: location
  sku: {
    name: 'Standard'
  }
}

resource deadLetterQueue 'Microsoft.ServiceBus/namespaces/queues@2022-10-01-preview' = {
  parent: serviceBus
  name: 'sbq-etl-dead-letter'
  properties: {
    maxDeliveryCount: 10
    deadLetteringOnMessageExpiration: true
  }
}

// --- Key Vault Access Policy for Function Identity ---
resource keyVault 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}

resource kvAccessPolicy 'Microsoft.KeyVault/vaults/accessPolicies@2023-07-01' = {
  parent: keyVault
  name: 'add'
  properties: {
    accessPolicies: [
      {
        tenantId: subscription().tenantId
        objectId: functionIdentity.properties.principalId
        permissions: {
          secrets: ['get', 'list']
        }
      }
    ]
  }
}

// --- Outputs ---
output functionAppUrl string = 'https://${functionApp.properties.defaultHostName}'
output logicAppUrl string = 'https://${logicApp.properties.defaultHostName}'
output functionIdentityId string = functionIdentity.id
