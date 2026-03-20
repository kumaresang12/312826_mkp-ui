import { gql } from "@apollo/client";

export const fetchAgentQuery = gql`
query FetchAgents {
    fetchAgents {
        statusCode
        statusMessage
        data
    }
}`;

export const recommendAgentsQuery = gql`
query RecommendAgents($name: String, $departmentId: Int, $domainIds: [Int]) {
    recommendAgents(name: $name, departmentId: $departmentId, domainIds: $domainIds) {
        statusCode
        statusMessage
        data {
            assetId
            agentType
            contributionId
            name
            description
            audience
            version
            capabilities
            domainIds
            departmentId
            repoUrl
            ecrUrl
            branch
            agentEndpoint
            validationStatus
            isPublish
            isActive
            a2aCompliant
            mcpCompliant
            timeSavedPerExec
            costPerExec
            estRoi
            estTimePerMonth
            estNetValPerMonth
            createdBy
            validations {
                validationStages
            }
        }
    }
}`;

export const fetchAgentsWithAssetIdQuery = gql`
query FetchAgents($assetId: String!) {
    fetchAgents(assetId: $assetId) {
        statusCode
        statusMessage
        data
    }
}`;

export const fetchFavoriteAgentsQuery = gql`
query FetchFavoriteAgents($enterpriseId: String!) {
    fetchFavoriteAgents(enterpriseId: $enterpriseId) {
        statusCode
        statusMessage
        data {
            favoriteAssets
            recentlyusedAssets
        }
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
query FetchAssetTypes {
    fetchAssetTypes {
        statusCode
        statusMessage
        data {
            assetTypeId
            assetTypeName
            description
            image
            referenceTableName
            label
        }
    }
}`;

export const fetchCatalogDataQuery = gql`
query FetchCatalogData {
    fetchCatalogData {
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
            }
        }
    }
}
`;

export const fetchDepartmentsQuery = gql`
query FetchDepartments {
    fetchDepartments {
        statusCode
        statusMessage
        data {
            departmentId
            departmentName
            description
            isActive
        }
    }
}`;

export const fetchDomainsQuery = gql`
query FetchDomains {
    fetchDomains {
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

export const fetchValidatorStatusQuery = gql`
query FetchValidatorStatus($contributionId: UUID!) {
    fetchValidatorStatus(contributionId: $contributionId) {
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
) {
    fetchContributions(
        agentName: $agentName
        departments: $departments
        statuses: $statuses
        failureTypes: $failureTypes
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
            duration
            createdBy
            departmentName
            enabledForUser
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
query FetchContributionByDepartment {
    fetchContributionByDepartment {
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
query FetchContributionCount {
    fetchContributionCount {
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
query FetchDataHubFileContent($filePath: String!, $fileName: String!) {
    fetchDataHubFileContent(filePath: $filePath, fileName: $fileName) {
        statusCode
        statusMessage
        data {
            name
            status
            summary
            checks {
                name
                status
                details
            }
        }
    }
}
`;

export const fetchActiveValidationsQuery = gql`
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
  query FetchValidationsByDepartment($departmentId: Int!) {
    fetchValidationsByDepartment(departmentId: $departmentId) {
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

/** Deployed agent validation. Variables: { input: ValidateAgentInput }; manifest is a structured object (agentType, metadata, serviceEndpoint, invocationEndpoint, health, hasUI). */
export const VALIDATE_DEPLOYED_AGENT_QUERY = gql`
    query validateAgent($input: ValidateAgentInput!) {
    validateAgent(input: $input) {
        statusCode
        statusMessage
        data {
            validManifest
            errors
            warnings
            agentName
            healthStatus
            chatStatus
            chatResponse
        }
    }
}
`;