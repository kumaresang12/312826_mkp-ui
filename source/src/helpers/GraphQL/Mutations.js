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
        $version: String
        $catalogId: Int
        $catalogDataId: Int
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
export const ADD_AGENT_MUTATION = gql`
    mutation AddAgent ($input: AgentCreateInput!) {
        addAgent(input: $input ) {
            statusCode
            statusMessage
            data
        }
    }
`