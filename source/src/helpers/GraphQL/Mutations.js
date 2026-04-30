import { gql } from "@apollo/client";


export const SAVE_VALIDATION = gql`
  mutation SaveValidation($input: SaveValidationInput!) {
    saveValidation(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;



export const ADD_VALIDATION = gql`
  mutation AddValidation($input: ValidationCreateInput!) {
    addValidation(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;

export const UPDATE_VALIDATION = gql`
  mutation UpdateValidation($validationId: Int!, $input: ValidationUpdateInput!) {
    updateValidation(validationId: $validationId, input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;
export const UPDATE_RUNTIME = gql`
  mutation UpdateRuntime($runtimeId: Int!, $input: RuntimeUpdateInput!) {
    updateRuntime(runtimeId: $runtimeId, input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;
export const UPDATE_DISPLAY_CARD_ITEMS_MUTATION = gql`
  mutation UpdateDisplayCardItems($input: UpdateDisplayCardItemsInput!) {
    updateDisplayCardItems(input: $input) {
      statusCode
      statusMessage
    }
  }
`;
export const  ADD_RUNTIME = gql`
  mutation AddRuntime($input: RuntimeCreateInput!) {
    addRuntime(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;
export const addFavoriteAssetMutation = gql`
mutation AddFavoriteAsset($assetId: String!, $enterpriseId: String!) {
    addFavoriteAsset(assetId: $assetId, enterpriseId: $enterpriseId) {
        statusCode
        statusMessage
        data
    }
}`;

export const removeFavoriteAssetMutation = gql`
mutation RemoveFavoriteAsset($assetId: String!, $enterpriseId: String!) {
    removeFavoriteAsset(assetId: $assetId, enterpriseId: $enterpriseId) {
        statusCode
        statusMessage
        data
    }
}`;
export const saveContribution = gql`
mutation SaveContribution(
        $agentType: String!
        $createdBy: String!
        $manifest: JSONString!
        $name: String!
        $a2aCompliant: Boolean
        $audience: [String]
        $capabilities: [String]
        $costPerExec: Float
        $departmentId: Int
        $description: String
        $domainIds: [Int]
        $estNetValPerMonth: Float
        $estRoi: Float
        $estTimePerMonth: Float
        $mcpCompliant: Boolean
        $timeSavedPerExec: Float
        $integration: [String]
        $usage: JSONString
        $version: String
        $catalogId: [Int]
        $catalogDataId: [Int]
    ) {
    saveContribution(
        agentType: $agentType
        createdBy: $createdBy
        manifest: $manifest
        name: $name
        a2aCompliant: $a2aCompliant
        audience: $audience
        capabilities: $capabilities
        costPerExec: $costPerExec
        departmentId: $departmentId
        description: $description
        domainIds: $domainIds
        estNetValPerMonth: $estNetValPerMonth
        estRoi: $estRoi
        estTimePerMonth: $estTimePerMonth
        mcpCompliant: $mcpCompliant
        timeSavedPerExec: $timeSavedPerExec
        integration: $integration
        usage: $usage
        version: $version
        catalogId: $catalogId
        catalogDataId: $catalogDataId
    ) {
        statusCode
        statusMessage
        statusDetails
        contributionId
        agentId
        repoUrl
        branch
        finalManifest
    }
}
`;

export const validateContribution = gql`
mutation ValidateContribution(
  $branch: String!
  $contributionAsset: String!
  $contributionId: UUID!
  $createdBy: String!
  $domains: [String!]!
  $repoUrl: String!
  $validators: [String!]!
  $departmentId: Int!
  $agentId: Int!
) {
  validateContribution(
    branch: $branch
    contributionAsset: $contributionAsset
    contributionId: $contributionId
    createdBy: $createdBy
    domains: $domains
    repoUrl: $repoUrl
    validators: $validators
    departmentId: $departmentId
    agentId: $agentId
  ) {
    statusCode
    statusMessage
    contributionId
    complianceChecks {
      validationId
      validatorName
    }
  }
}
`;



export const SecretStoreValidation = gql`
  mutation secretStoreDetailsValidation($input: SecretStoreValidationInput!) {
    secretStoreDetailsValidation(input: $input) {
      validationReport {
        stepName
        status
        message
        statusCode
        secretName
      }
    }
  }
`;
export const reviewContribution = gql`
mutation ReviewContribution(
        $agentId: Int!
        $branch: String
        $name: String
    ) {
    reviewContribution(
        agentId: $agentId
        branch: $branch
        name: $name
    ) {
        statusCode
        statusMessage
        statusDetails
    }
}
`;

export const approveContribution = gql`
mutation ApproveContribution($agentId: Int!, $mergeRef: String, $name: String) {
    approveContribution(agentId: $agentId, mergeRef: $mergeRef, name: $name) {
        statusCode
        statusMessage
        statusDetails
    }
}
`;

export const rejectContribution = gql`
mutation RejectContribution($agentId: Int!, $mergeRef: String, $name: String) {
    rejectContribution(agentId: $agentId, mergeRef: $mergeRef, name: $name) {
        statusCode
        statusMessage
        statusDetails
    }
}
`;

export const needsChangesContribution = gql`
mutation NeedsChangesContribution($agentId: Int!) {
    needsChangesContribution(agentId: $agentId) {
        statusCode
        statusMessage
        statusDetails
    }
}
`;

export const saveMcpContribution = gql`
mutation SaveMcpContribution(
        $department: Int!
        $manifest: JSONString!
        $mcpType: String!
        $name: String!
        $version: String!
        $capabilities: [String]
        $catalog: [Int]
        $catalogData: [Int]
        $description: String
        $domain: [Int]
        $integrations: [String]
        $license: String
        $publisher: String
        $runtime: String
        $updatedBy: String
        $usage: GenericScalar
    ) {
    saveMcpContribution(
        department: $department
        manifest: $manifest
        mcpType: $mcpType
        name: $name
        version: $version
        capabilities: $capabilities
        catalog: $catalog
        catalogData: $catalogData
        description: $description
        domain: $domain
        integrations: $integrations
        license: $license
        publisher: $publisher
        runtime: $runtime
        updatedBy: $updatedBy
        usage: $usage
    ) {
        status
        statusMessage
        data {
            mcpDetails {
                id
                assetId
                name
                mcpType
                version
                publisher
                usage
                createdAt
            }
        }
    }
}
`;

export const uploadCatalogPolicies = gql`
mutation UploadCatalogPolicies(
        $content: String!
        $contributionId: String!
        $fileName: String!
        $policyType: String!
    ) {
    uploadCatalogPolicies(
        content: $content
        contributionId: $contributionId
        fileName: $fileName
        policyType: $policyType
    ) {
        statusCode
        statusMessage
        statusDetails
        uploadStatus
    }
}
`;

export const imageGenContribution = gql`
mutation ImageGenContribution($agentId: Int!, $runtimeName: String!, $runtimeType: String!) {
    imageGenContribution(agentId: $agentId, runtimeName: $runtimeName, runtimeType: $runtimeType) {
        statusCode
        statusMessage
    }
}
`;

export const deploySourceCodeContribution = gql`
mutation DeploySourceCodeContribution(
        $agentId: Int!
        $configmapValues: JSONString!
        $dns: String!
        $image: String!
        $namespace: String!
        $port: Int!
        $regcredName: String!
        $hasUi: Boolean
        $invokePath: String
    ) {
    deploySourceCodeContribution(
        agentId: $agentId
        configmapValues: $configmapValues
        dns: $dns
        image: $image
        namespace: $namespace
        port: $port
        regcredName: $regcredName
        hasUi: $hasUi
        invokePath: $invokePath
    ) {
        statusCode
        statusMessage
        route
    }
}
`;

export const saveCustomRuntimeContribution = gql`
mutation SaveCustomRuntimeContribution($contributionId: String!, $namespace: String!) {
    saveCustomRuntimeContribution(contributionId: $contributionId, namespace: $namespace) {
        statusCode
        statusMessage
        saveRuntimeStatus
    }
}
`;

export const updateMcpStatusContribution = gql`
mutation UpdateMcpStatusContribution($id: Int!, $status: String!) {
    updateMcpStatusContribution(id: $id, status: $status) {
        status
        statusMessage
        data {
            mcpDetails {
                id
                assetId
                name
                mcpType
                version
                publisher
                status
                published
                deployed
                updatedBy
            }
        }
    }
}
`;

export const activateMcpContribution = gql`
mutation ActivateMcpContribution($id: Int!) {
    activateMcpContribution(id: $id) {
        status
        statusMessage
        data {
            mcpDetails {
                id
                assetId
                name
                mcpType
                version
                publisher
                status
                published
                deployed
                updatedBy
            }
        }
    }
}
`;

export const activateAgentContribution = gql`
mutation ActivateAgentContribution($agentId: Int!, $namespace: String!, $regcredName: String!) {
    activateAgentContribution(agentId: $agentId, namespace: $namespace, regcredName: $regcredName) {
        statusCode
        statusMessage
        route
    }
}
`;

export const SaveSecretStoreConfiguration = gql`
  mutation SaveSecretStoreDetails($input: SaveSecretInput!) {
    SaveSecretStoreDetails(input: $input) {
        statusCode
        status
        message
      }
    }
`;

export const SAVE_OBJECT_STORAGE = gql`
  mutation ObjectStoreConfiguration(
    $queryType: String!
    $accessKey: String!
    $bucketName: String!
    $region: String!
    $secretKey: String!
    $storageType: String!
    $objectStorageId: Int
  ) {
    ObjectStoreConfiguration(
      queryType: $queryType
      accessKey: $accessKey
      bucketName: $bucketName
      region: $region
      secretKey: $secretKey
      storageType: $storageType
      objectStorageId: $objectStorageId
    ) {
      objectStorageConfigOutput {
        statusCode
        statusMessage
        data
      }
    }
  }
`;

export const OBJECT_STORAGE_VALIDATION = gql`
  mutation ObjectStorageValidation($input: ObjectStorageInput!) {
    objectStorageValidation(input: $input) {
      validationReport {
        stepName
        status
        message
      }
    }
  }
`;

export const SAVE_NAVIGATION_PANE_CONFIG = gql`
mutation SaveNavigationPaneConfig($input: SaveNavigationPaneConfigInput!) {
    saveNavigationPaneConfig(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;

export const ADD_NAVIGATION_PANE = gql`
  mutation AddNavigationPane($input: NavigationPaneCreateInput!) {
    addNavigationPane(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;
export const updateLLMConfigMutation = gql`
mutation UpdateLlmConfig($llmId: Int!, $input: LlmConfigCreateInput!) {
  updateLlmConfig(input: $input, llmId: $llmId) {
    statusCode
    statusMessage
    data
  }
}
`

export const createLLMConfigMutation = gql`
mutation CreateLlmConfig($input: LlmConfigCreateInput!) {
  createLlmConfig(input: $input) {
    statusCode
    statusMessage
    data
  }
}
`
export const EditVectorConfiguration = gql`
  mutation EditVectorConfig(
    $vectorConfigId: Int!
    $username: String!
    $password: String!
  ) {
    editVectorConfig(
      vectorConfigId: $vectorConfigId
      username: $username
      password: $password
    ) {
      success
      username
      errorCode
      message
    }
  }
`;

export const insertScmConfigMutation = gql`
  mutation Scmconfig(
    $organization: String!
    $repoUrl: String!
    $scmName: String!
    $tokenName: String!
  ) {
    scmconfig(
      organization: $organization
      repoUrl: $repoUrl
      scmName: $scmName
      tokenName: $tokenName
    ) {
      SCMConfigoutput {
        statusCode
        statusMessage
        data
      }
    }
  }
`;

export const InsertVectorConfiguration = gql`
    mutation AddVectorConfig(
        $password: String!
        $port: Int!
        $url: String!
        $username: String!
        $vectorType: String!
    ) {
    addVectorConfig(
        password: $password
        port: $port
        url: $url
        username: $username
        vectorType: $vectorType
    ) {
        success
        username
        errorCode
        message
    }
}`



export const ValidateDBConfiguration = gql`
  mutation VerifyDbConnection($input: DBConnectionInput!) {
    verifyDbConnection(input: $input) {
      status
      statusCode
      details {
        overallStatus
        validations {
          toolName
          status
          message
        }
      }
    }
  }
`;
export const ValidateVectorConfigMutation = gql`
    mutation ValidateVectorConfig(
    $host: String!
    $password : String!
    $port : Int!
    $username : String!
    ) {
    validateVectorConfig(
        host: $host
        password: $password
        port: $port
        username: $username
    ) {
        statusCode
        statusMessage
        data {
            validationSuccessful
            operations {
                name
                success
                message
            }
        }
    }
}
`
export const InsertDBConfiguration = gql`
  mutation AddAppConfig($input: AppConfigCreateInput!) {
    addAppConfig(input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;

export const UpdateAppConfig = gql`
  mutation UpdateAppConfig($configId: Int!, $input: AppConfigUpdateInput!) {
    updateAppConfig(configId: $configId, input: $input) {
      statusCode
      statusMessage
      data
    }
  }
`;

export const ADD_CATALOG_MUTATION = gql`
  mutation AddCatalog ($input: AddCatalogInput!) {
    addCatalog(input: $input) {
        statusCode
        statusMessage
        data {
            catalogId
            catalogName
            catalogDescription
            isActive
        }
    }
}`;

export const ADD_CATALOG_DATA_MUTATION = gql`
  mutation AddCatalogData($input:AddCatalogDataInput!) {
    addCatalogData(input: $input) {
        statusCode
        statusMessage
        data {
            catalogDataId
            catalogId
            catalogDataName
            isActive
        }
    }
}`;

export const SAVE_CATALOG_DATA_MUTATION = gql`
  mutation SaveCatalogData($input: SaveCatalogDataInput!) {
    saveCatalogData(input: $input) {
        statusCode
        statusMessage
    }
}`;

export const ADD_AGENT_MUTATION = gql`
    mutation AddAgent ($input: AgentCreateInput!) {
        addAgent(input: $input ) {
            statusCode
            statusMessage
            data
        }
    }
`
export const CheckSessionId = gql`
mutation checkSessionId($agentName: String!, $assetId: String!, $username: String!) {
  checkSessionId(agentName: $agentName, assetId: $assetId,  username: $username) {
        statusCode
        statusMessage
        data {
          sessionId
          isNew
      }
    }
}`;

export const fetchRuntimes = gql`
query FetchRuntimes($lang: String) {
    fetchRuntimes(lang: $lang) {
        statusCode
        statusMessage
        data {
            runtimeId
            runtimeName
            description
            runtimeService
            runtimeType
            cloudProvider
            namespace
            runtimeInputRegistrationDetails
            runtimeOutputRegistrationDetails
            status
            isActive
            createdAt
            updatedAt
        }
    }
}
`;

export const DELETE_NAVIGATION_PANE = gql`
  mutation DeleteNavigationPane($navigationPaneId: Int!) {
    deleteNavigationPane(navigationPaneId: $navigationPaneId) {
      statusCode
      statusMessage
      data
    }
  }
`;

export const UpdateDepartmentCatalog = gql`
  mutation UpdateDepartmentCatalog($input: UpdateDepartmentCatalogInput!) {
    updateDepartmentCatalog(input: $input) {
      statusMessage
      statusCode
    }
  }
`;

export const CreateGroup = gql`
  mutation CreateGroup($groupName: String!) {
    createGroup(groupName: $groupName)
  }
`;



export const PACKAGED_AGENT_UPLOAD_MANIFEST_MUTATION = gql`
  mutation ($file: Upload!, $repoUrl: String!) {
      uploadManifest(file: $file, repoUrl: $repoUrl) {
      statusCode
      statusMessage
      data
    }
}`;


export const PACKAGED_AGENT_CREATE_REPO_MUTATION = gql`
    mutation CreateRepoForImageSubmission ($createdBy: String!, $name: String!) {
        CreateRepoForImageSubmission(createdBy: $createdBy, name: $name) {
            statusCode
            statusMessage
            statusDetails
            repoUrl
            branch
        }
}`;

export const PACKAGED_AGENT_GENERATE_MANIFEST = gql`
    mutation GenerateManifest ($input:ManifestValidationInput!) {
        generateManifest(input: $input){
            isValid
            validationErrors
            warnings
            analysis
            recommendations
            crdGenerated
            kubernetesVersion
            kubernetesManifests
            generatedFiles
            k8sValidation
            generationMethod    
        }
}`;


export const PACKAGED_AGENT_TEST_DEPLOYMENT = gql`
    mutation KubernetesDeployment ($input: KubernetesDeploymentInput! ) {
    kubernetesDeployment(input: $input) {
        statusCode
        statusMessage
        endpoint
        data
    }
}`;


export const DEPLOYED_AGENT_UPDATE_APPROVE_STATUS = gql`
  mutation UpdateApproveStatus($agentId: Int!, $branch: String!) {
    updateApproveStatus(agentId: $agentId, branch: $branch) {
        statusCode
        statusMessage
        statusDetails
        contributionId
    }
}`;

export const PACKAGED_AGENT_UPDATE_APPROVE_STATUS = gql`
  mutation packageUpdateApproveStatus($agentId: Int!, $branch: String!) {
    packageUpdateApproveStatus(agentId: $agentId, branch: $branch) {
        statusCode
        statusMessage
        statusDetails
        contributionId
    }
}`;

export const PACKAGED_AGENT_DEPLOYMENT = gql`
  mutation PackageDeployment($input: PackageDeploymentInput!) {
    packageDeployment(input: $input) {
        statusCode
        statusMessage
        data
    }
}`;


export const PACKAGED_AGENT_CREATE_AGENT_AUTHENTICATION = gql`
  mutation CreateAgentAuthentication($input: AgentAuthenticationCreateInput!) {
    createAgentAuthentication(input: $input) {
        statusCode
        statusMessage
        data
    }
}`;

export const PACKAGED_AGENT_UPDATE_PUBLISH_STATUS = gql`
  mutation PackageUpdateDeployStatus($agentId: Int!) {
    packageUpdateDeployStatus(agentId: $agentId) {
        statusCode
        statusMessage
        statusDetails
        contributionId
        agentId
        deployed
        updatedAt
    }
}`;

export const AGENT_ADD_MANIFEST_TO_OBJECT_STORE = gql`
  mutation AddManifestToObjectStore($agentId: Int!, $contributionId: String!, $manifest: JSONString!) {
    addManifestToObjectStore(agentId: $agentId, contributionId: $contributionId, manifest: $manifest) {
        statusCode
        statusMessage
        statusDetails
        contributionId
        agentId
        finalManifest
    }
}`;

export const AGENT_ADD_MANIFEST_TO_VECTOR_STORE = gql`
  mutation ApproveDeployedAgent($agentId: Int!) {
    approveDeployedAgent(agentId: $agentId) {
        statusCode
        statusMessage
        statusDetails
    }
}`;

export const PACKAGED_AGENT_UPDATE_AGENT_AUTHENTICATION = gql`
  mutation UpdateAgentAuthentication ($agentAuthenticationId: Int!, $input: AgentAuthenticationUpdateInput!) {
    updateAgentAuthentication(agentAuthenticationId: $agentAuthenticationId, input: $input) {
        statusCode
        statusMessage
        data
    }
}`;

//CR validations 
//Testing connectivity of container registry
export const TestRegistryConnectivity = gql`
  mutation TestRegistryConnectivity(
    $registryServer: String!
    $username: String!
    $password: String!
    $imagename: String!
    $imagetag:String!
  ) {
    testRegistryConnectivity(
     registryServer : $registryServer
     username : $username
     password : $password
     imagename: $imagename
     imagetag: $imagetag

    ) {
      testConnectoutput {
        statusCode
        statusMessage
        result
      }
    }
  }
`;
//Push validation of container registry
export const TestImagePull = gql`
  mutation testImagePull(
    $registryServer: String!
    $username: String!
    $password: String!
    $imagename: String!
    $imagetag:String!
  ) {
    testImagePull(
     registryServer : $registryServer
     username : $username
     password : $password
     imagename: $imagename
     imagetag: $imagetag

    ) {
      testImagePullOutput {
        statusCode
        statusMessage
        result
      }
    }
  }
`;

export const testImagePush = gql`
  mutation testImagePush(
    $registryServer: String!
    $username: String!
    $password: String!
    $imagename: String!
    $imagetag:String!
  ) {
    testImagePush(
     registryServer : $registryServer
     username : $username
     password : $password
     imagename: $imagename
     imagetag: $imagetag

    ) {
      testImagePushOutput {
        statusCode
        statusMessage
        result
      }
    }
  }

`;



export const SaveRegistryConfig = gql`
  mutation saveRegistryConfig (
    $registryServer: String!
    $registryType:String!
    $username: String!
    $password: String!
 
  ) {
    saveRegistryConfig(
     registryServer : $registryServer
     registryType: $registryType
     username : $username
     password : $password
    ) {
      saveRegistryConfigOutput {
        statusCode
        statusMessage
        data
      }
    }
  }

`;




