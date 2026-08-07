import { gql } from "@apollo/client";

export const fetchAgentQuery = gql`
query FetchAgents($lang:String, $page:Int, $limit:Int, $catalogId:Int, $catalogDataId:Int, $audience:[String], $assetIds:[String]) {
  fetchAgents(lang:$lang, page:$page, limit:$limit, catalogId:$catalogId, catalogDataId:$catalogDataId, audience:$audience, assetIds:$assetIds) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const fetchMCPsQuery = gql`
query FetchMCPs($lang: String, $page:Int, $limit:Int, $assetId:String, $assetIds:[String], $catalogId:Int, $catalogDataId:Int) {
  fetchMCPs(lang: $lang, page:$page, limit:$limit, assetId:$assetId, assetIds:$assetIds, catalogId:$catalogId, catalogDataId:$catalogDataId) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const fetchSkillsQuery = gql`
query FetchSkills($lang:String, $page:Int, $limit:Int, $catalogId:Int, $catalogDataId:Int, $audience:[String], $assetIds:[String]) {
  fetchSkills(lang:$lang, page:$page, limit:$limit, catalogId:$catalogId, catalogDataId:$catalogDataId, audience:$audience, assetIds:$assetIds) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const fetchDataProductsQuery = gql`
query FetchDataProducts($assetId:String, $lang:String, $assetIds:[String], $page:Int, $limit:Int, $catalogId:Int, $catalogDataId:Int, $audience:[String]) {
  fetchDataProducts(assetId:$assetId, lang:$lang, assetIds:$assetIds, page:$page, limit:$limit, catalogId:$catalogId, catalogDataId:$catalogDataId, audience:$audience) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const fetchPluginsQuery = gql`
query FetchPlugins($lang: String, $page:Int, $limit:Int, $assetId:String, $assetIds:[String], $catalogId:Int, $catalogDataId:Int) {
  fetchPlugins(lang: $lang, page:$page, limit:$limit, assetId:$assetId, assetIds:$assetIds, catalogId:$catalogId, catalogDataId:$catalogDataId) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const recommendAgentsQuery = gql`
query RecommendAgents($name: String, $departmentId: Int, $domainIds: [Int], $lang: String) {
    recommendAgents(name: $name, departmentId: $departmentId, domainIds: $domainIds, lang: $lang) {
        statusCode
        statusMessage
        data
    }
}`;

export const fetchAgentsWithAssetIdQuery = gql`
query FetchAgents($assetId: String!, $lang: String) {
  fetchAgents(assetId: $assetId, lang: $lang) {
    statusCode
    statusMessage
    totalCount
    data
  }
}`;

export const fetchFavoriteAgentsQuery = gql`
query FetchFavoriteAgents($enterpriseId: String!, $lang: String) {
    fetchFavoriteAgents(enterpriseId: $enterpriseId, lang: $lang) {
        statusCode
        statusMessage
        data {
            favoriteAssets
            recentlyusedAssets
        }
    }
}`;

export const fetchAgentRunCountsQuery = gql`
query FetchAgentRunCounts($assetIds: [String]) {
    fetchAgentRunCounts(assetIds: $assetIds) {
        statusCode
        statusMessage
        data
    }
}`;

export const fetchSectionsQuery = gql`
query FetchSections {
    fetchSections {
        statusCode
        statusMessage
        data {
            catalogId
            catalogName
            catalogDescription
            catalogData {
                catalogDataId
                catalogDataName
                icon
            }
        }
    }
}`;

export const fetchAssetTypesQuery = gql`
query FetchAssetTypes($lang: String) {
    fetchAssetTypes(lang: $lang) {
        statusCode
        statusMessage
        data {
            assetTypeId
            assetTypeName
            displayName
            description
            image
            referenceTableName
            label
            isActive
            isEnabled
        }
    }
}`;

export const fetchCatalogDataQuery = gql`
query FetchCatalogData($lang: String) {
    fetchCatalogData(lang: $lang) {
        statusCode
        statusMessage
        data {
            catalogId
            catalogName
            catalogDescription
            isActive
            catalogItems {
                catalogDataId
                catalogDataName
                isActive
                icon
            }
        }
    }
}
`;

export const fetchDepartmentsQuery = gql`
query FetchDepartments($lang: String) {
    fetchDepartments(lang: $lang) {
        statusCode
        statusMessage
        data {
            departmentId
            departmentName
            displayName
            description
            isActive
        }
    }
}`;

export const fetchDomainsQuery = gql`
query FetchDomains($lang: String) {
    fetchDomains(lang: $lang) {
        statusCode
        statusMessage
        data {
            domainId
            domainName
            description
            isActive
        }
    }
}`;

export const fetchRuntimesQuery = gql`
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

export const fetchValidatorStatusQuery = gql`
query FetchValidatorStatus($contributionId: UUID!,$lang:String) {
    fetchValidatorStatus(contributionId: $contributionId, lang:$lang) {
        statusCode
        statusMessage
        data {
            agentId
            name
            branch
            validators {
                validationId
                validatorId
                validatorName
                validatorStatus
                updatedAt
            }
        }
    }
}`;

export const fetchContributions = gql`
query FetchContributions(
    $agentName: String
    $departments: [String]
    $statuses: [String]
    $failureTypes: [String]
    $lang:String
) {
    fetchContributions(
        agentName: $agentName
        departments: $departments
        statuses: $statuses
        failureTypes: $failureTypes
        lang:$lang
    ) {
        statusCode
        statusMessage
        data {
            agentId
            name
            agentType
            version
            contributionId
            contributionStatus
            mergeRef
            branch
            duration
            createdBy
            departmentName
            deployed
            runtime
            enabledForUser
            repoUrl
            a2aCompliant
            mcpCompliant
            data {
                id
                validatorId
                validatorName
                validatorStatus
            }
        }
    }
}
`;

export const fetchContributionByDepartment = gql`
query FetchContributionByDepartment ($lang: String){
    fetchContributionByDepartment (lang: $lang){
        statusCode
        statusMessage
        data {
            departmentId
            departmentName
            totalCount
            statuses {
                status
                count
            }
        }
    }
}
`;
 
export const fetchContributionCount = gql`
query FetchContributionCount($statuses: [String]) {
    fetchContributionCount(statuses: $statuses) {
        statusCode
        statusMessage
        totalCount
        data {
            status
            count
        }
    }
}
`;

export const fetchDataHubFileContent = gql`
query FetchDataHubFileContent($filePath: String!, $fileName: String!, $lang: String) {
    fetchDataHubFileContent(filePath: $filePath, fileName: $fileName, lang: $lang) {
        statusCode
        statusMessage
        data
    }
}
`;

export const fetchMcpContributions = gql`
query FetchMcpContributions($mcpName: String, $departments: [String], $statuses: [String],$lang:String) {
    fetchMcpContributions(mcpName: $mcpName, departments: $departments, statuses: $statuses,lang:$lang) {
        statusCode
        statusMessage
        data {
            id
            assetId
            name
            mcpType
            version
            contributionStatus
            mergeRef
            duration
            publisher
            departmentName
            published
            deployed
            usage
            enabledForUser
        }
    }
}
`;

export const fetchActiveValidationsQuery = gql`
query FetchActiveValidations(
        $departmentId: Int!
        $assetType: String!
        $contributionType: String!
        $lang: String
    ) {
    fetchActiveValidations(
        departmentId: $departmentId
        assetType: $assetType
        contributionType: $contributionType
        lang: $lang
    ) {
        statusCode
        statusMessage
        data {
            validationId
            departmentId
            validationName
            description
            fixSuggestion
            category
            isActive
            isMandatory
            url
            audience
            assetType
            severity
            contributionType
            validationType
        }
    }
}
`;
///settings

export const FETCH_ACTIVE_VALIDATIONS = gql`
  query FetchActiveValidations(
    $departmentId: Int!
    $assetType: String!
    $contributionType: String!
  ) {
    fetchActiveValidations(
      departmentId: $departmentId
      assetType: $assetType
      contributionType: $contributionType
    ) {
      statusCode
      statusMessage
      data {
        validationId
        departmentId
        validationName
        description
        fixSuggestion
        category
        isActive
        isMandatory
        url
        audience
        assetType
        severity
        contributionType
        validationType
      }
    }
  }
`;

export const FETCH_VALIDATIONS_BY_DEPARTMENT = gql`
  query FetchValidationsByDepartment($departmentId: Int!, $lang: String) {
    fetchValidationsByDepartment(departmentId: $departmentId, lang: $lang) {
      statusCode
      statusMessage
      data {
        validationId
        departmentId
        validationName
        description
        fixSuggestion
        category
        isActive
        isMandatory
        url
        audience
        assetType
        severity
        contributionType
        validationType
      }
    }
  }
`;
export const searchCatalogQuery = gql`
query catalogSearch($query: String!) {
  catalogSearch(query: $query) {
    statusCode
    statusMessage
    searchResult {
      assetId
      name
      description
      score
    }
  }
}`;

export const FETCH_SECRET_STORE_CONFIGURATIONS = gql`
    query FetchSecretStoreConfiguration{
    fetchSecretStoreConfiguration {
        statusCode
        statusMessage
        data {
            providerType
            isActive
            region
        }
    }
}`;

export const FETCH_OBJECT_STORE_CONFIGS = gql`
    query FetchObjectStore {
    fetchObjectStoredata {
        statusCode
        statusMessage
        data {
            objectStorageId
            storageType
            bucketName
            isActive
            region
        }
    }
}`;
export const FETCH_NAVIGATION_PANE = gql`
  query FetchNavigationPane($lang: String) {
    fetchNavigationPane(lang: $lang) {
      statusCode
      statusMessage
      data {
        navigationPaneId
        navigationPaneName
        navigationPaneDescription
        isActive
      }
    }
  }
`;

export const FETCH_ACTIVE_NAVIGATION_PANE_QUERY = gql`
  query FetchActiveNavigationPane {
    fetchActiveNavigationPane {
      statusCode
      statusMessage
      data {
        navigationPaneId
        navigationPaneName
        navigationPaneDescription
        isActive
      }
    }
  }
`;

export const ValidateSCMConf = gql`
    query ValidateSCMConf($url: String!, $token: String!, $organization: String!, $scmType: String!, $enterpriseId: String!) {
        validateSCMConf(url: $url, token: $token, organization: $organization, scmType: $scmType, enterpriseId: $enterpriseId) {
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

export const FETCH_CATALOG_DATA_QUERY = gql`
   query FetchCatalogData($lang: String) {
    fetchCatalogData(lang: $lang) {
      statusCode
      statusMessage
      data {
        catalogId
        catalogName
        catalogDescription
        isActive
        catalogItems {
          catalogDataId
          catalogDataName
          isActive
          icon
        }
      }
    }
  }
`;

export const ListDBConfigurations = gql`
  query FetchConfigsByType($configType: String!) {
    fetchConfigsByType(configType: $configType) {
      statusCode
      statusMessage
      data {
        id
        configType
        configName
        configData
        isActive
      }
    }
  }
`;

export const FETCH_CONFIG_BY_TYPE_AND_NAME = gql`
  query FetchConfigByTypeAndName($configType: String!, $configName: String!) {
    fetchConfigByTypeAndName(configType: $configType, configName: $configName) {
      statusCode
      statusMessage
      data {
        id
        configType
        configName
        configData
        isActive
        createdAt
        updatedAt
      }
    }
  }
`;

export const Fetchscmconfig = gql`
  query Fetchscmconfig {
    fetchscmconfig {
      statusCode
      statusMessage
      data {
        scmName
        repoUrl
        organization
        tokenName
      }
    }
  }
`;
export const ListVectorConfigurations = gql`
  query ListVectorConfig($lang: String) {
    listVectorConfig(lang: $lang) {
      statusCode
      statusMessage
      data {
        vectorConfigId
        vectorType
        url
        port
        username
      }
    }
  }
`;

export const ListLLMConfigurations = gql`
  query LlmConfigs($lang: String) {
    llmConfigs(lang: $lang) {
      statusCode
      statusMessage
      data {
        llmId
        agentOrchestratorName
        provider
        model
        modelDescription
        endpoint
        token
      }
    }
  }
`;

export const VALIDATE_DEPLOYED_AGENT_QUERY = gql`
  query ValidateAgent($manifestFile: Upload!, $mcpManifestFile: Upload, $a2aManifestFile: Upload) {
    validateAgent(manifestFile: $manifestFile, mcpManifestFile: $mcpManifestFile, a2aManifestFile: $a2aManifestFile) {
      statusCode
      statusMessage
      data {
        validManifest
        errors
        warnings
        suggestions
        agentName
        agentMode
        healthStatus
        chatStatus
        chatResponse
        uiValidation
        mcpDetails
        a2aDetails
        llmAnalysis
      }
    }
  }
`;

export const FetchChatHistory = gql`
query fetchChatHistory($sessionId: String!,  $assetId: String!, $username: String!, $lang: String) {
    fetchChatHistory(sessionId: $sessionId,  assetId: $assetId, username: $username, lang: $lang) {
        statusCode
        statusMessage
        data {
            sessionId
            userName
            assetId
            updatedAt
            conversation {
                role
                content
            }
            nextPrompt
        }
    }
}`;

export const InvokeAgentRuntime = gql`
  query invokeAgentRuntime($assetId: String!, $agentRuntimeType: String!, $username: String!, $userPrompt: String!, $sessionId: String!, $extraVariables: GenericScalar, $lang: String) {
    invokeAgentRuntime(assetId: $assetId, agentRuntimeType: $agentRuntimeType, username: $username, userPrompt: $userPrompt, sessionId: $sessionId, extraVariables: $extraVariables, lang: $lang) {
      statusCode
      statusMessage
      data {
        agentResponse
        nextPrompt
        expectedFormat
      }
    }
  }
`;

export const FETCH_DISPLAY_CARD_ITEMS = gql`
  query FetchDisplayCardItems($lang: String) {
    fetchDisplayCardItems(lang: $lang) {
      statusCode
      statusMessage
      data {
        cardItemsId
        cardName
        description
        logo
        isActive
      }
    }
  }
`;

export const FETCH_LEFT_NAV_CATALOG_DATA_QUERY = gql`
  query FetchLeftNavCatalogData($lang: String) {
    fetchLeftNavCatalogData(lang: $lang) {
        statusCode
        statusMessage
        data {
            catalogId
            catalogName
            catalogDescription
            catalogItems {
                catalogDataId
                catalogDataName
                isActive
                icon
            }
        }
    }
}`;


export const FETCH_RUNTIMES = gql`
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
        status
        isActive
        createdAt
        updatedAt
      }
    }
  }
`;

export const fetchDepartmentCatalogQuery = gql`
  query FetchDepartmentCatalog($departmentId: Int!,$lang: String) {
    fetchDepartmentCatalog(departmentId: $departmentId,lang: $lang) {
      statusCode
      statusMessage
      data {
        departmentId
        departmentName
        catalogs {
          catalogId
          catalogName
          catalogDescription
          isActive
          catalogItems {
            catalogDataId
            catalogDataName
            isActive
            icon
          }
        }
      }
    }
  }
`;

export const PACKAGED_AGENT_CHECK_IMAGE_EXISTS = gql`
    query CheckImageExists($projectPath: String!) {
    checkImageExists(projectPath: $projectPath) {
        statusCode
        statusMessage
        data
    }
}`;

export const getSCMConfiguration = gql`
query FetchSCMConfig {
  fetchscmconfig {
    statusCode
    statusMessage
    data {
      tokenName
    }
  }
}
`;


export const FETCH_AGENT_AUTHENTICATIONS = gql`
  query AgentAuthentications {
    agentAuthentications {
        statusCode
        statusMessage
        data {
            agentAuthenticationId
            agentType
            agentId
            agentName
            authType
        }
    }
}
`

export const fetchContributionSkill = gql`
query FetchContributionSkill($skillName: String, $departments: [String], $statuses: [String]) {
    fetchContributionSkill(skillName: $skillName, departments: $departments, statuses: $statuses) {
        statusCode
        statusMessage
        data {
            id
            contributionId
            assetId
            name
            skillType
            executable
            version
            contributionStatus
            repoUrl
            branch
            mergeRef
            duration
            publisher
            departmentName
            published
            deployed
            usage
            enabledForUser
        }
    }
}
`;

export const VALIDATE_MCP_AGENT = gql`
  query ValidateMcpAgent ($manifestFile:Upload!, $mcpManifestFile: Upload) {
    validateMcpAgent(manifestFile: $manifestFile, mcpManifestFile: $mcpManifestFile) {
        statusCode
        statusMessage
        data {
            validManifest
            validMcp
            errors
            warnings
            suggestions
            agentName
            agentMode
            chatStatus
            chatResponse
            runtimeContext
            mcpDetails
        }
    }
}`;

export const VALIDATE_A2A_AGENT = gql`
  query ValidateA2AAgent($manifestFile: Upload!, $a2aConfig: Upload) {
    validateA2AAgent(manifestFile: $manifestFile, a2aConfig: $a2aConfig) {
        statusCode
        statusMessage
        data {
            validManifest
            validA2Aagent
            errors
            warnings
            suggestions
            agentName
            agentMode
            streaming
            inputMode
            responseKind
            taskState
            agentResponseSummary
            rawAgentResponse
            manifestHealthResult
        }
    }
}
`


export const FETCH_SECRET_STORE_CONFIG = gql`
  query FetchConfigSecretstoreByTypeAndName ($configType: String!, $configName: String!) {
    fetchConfigSecretstoreByTypeAndName(configType: $configType, configName: $configName) {
        statusCode
        statusMessage
        data {
            id
            configType
            configName
            configData
            isActive
            createdAt
            updatedAt
        }
    }
}
`
export const VALIDATE_DATA_SKILL_MANIFEST = gql`
query ValidateDataSkillsManifest($manifestFile: Upload!)
 {
  validateDataSkillsManifest(manifestFile: $manifestFile) {
    statusCode
    statusMessage
    data {
      outcome
      summary
      findings
      inferences
      riskLevel
      manifestName
      assetType
    }
  }
}
`

export const FETCH_DATA_PRODUCT_CONTRIBUTIONS = gql`
  query FetchDataProductContribution {
    fetchDataProductContribution {
        statusCode
        statusMessage
        data {
            id
            contributionId
            assetId
            name
            description
            dataProductType
            version
            publisher
            domain
            department
            departmentName
            published
            contributionStatus
            catalog
            catalogData
            usage
            duration
            enabledForUser
        }
    }
}

`

export const fetchPluginContributions = gql`
query FetchPluginContributions($pluginName: String, $departments: [String], $statuses: [String]) {
    fetchPluginContributions(pluginName: $pluginName, departments: $departments, statuses: $statuses) {
        statusCode
        statusMessage
        data {
            id
            contributionId
            assetId
            name
            pluginType
            version
            contributionStatus
            repoUrl
            branch
            mergeRef
            duration
            publisher
            platform
            departmentName
            published
            usage
            enabledForUser
        }
    }
}
`;
export const AGENT_AUTHENTICATION_BY_AGENT_NAME = gql`
query AgentAuthenticationByAgentName ($agentName: String!){
    agentAuthenticationByAgentName (agentName: $agentName){
        statusCode
        statusMessage
        data {
            agentAuthenticationId
            agentType
            agentId
            agentName
            authType
            username
            password
            clientId
            clientSecret
            clientScope
            tokenEndpoint
            token
            createdAt
            updatedAt
        }
    }
} 
`

export const FETCH_MANIFEST_FROM_OBJECT_STORE = gql`
  query FetchManifestFromObjectStore($contributionId: String!) {
    fetchManifestFromObjectStore(contributionId: $contributionId) {
        statusCode
        statusMessage
        data
    }
}`

export const AdoConnectionCheck = gql`
  query AdoConnectionCheck($token: String!, $namespace: String!, $workspace: String!, $scmType: String!) {
    adoConnectionCheck(token: $token, namespace: $namespace, workspace: $workspace, scmType: $scmType) {
      statusCode
      details {
        toolName
        status
        message
        data
      }
    }
  }
`;
export const GitlabConnectionCheck = gql`
  query gitlabConnectionCheck($token: String!,$namespace: String!,$baseUrl: String!,$scmType: String!) {
    gitlabConnectionCheck(token: $token, namespace: $namespace, baseUrl: $baseUrl, scmType: $scmType) {
      statusCode
      details {
        toolName
        status
        message
        data
      }
    }
  }
`;
