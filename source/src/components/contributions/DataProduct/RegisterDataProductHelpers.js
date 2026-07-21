export const FORM_DATA_TAB_ORDERS=[
    "technical",
    "basic",
    "schema",
    "audience",
    "governance"
];

export const DATA_PRODUCT_BASIC_INFO_FIELDS={
  name: "",
  description: "",
  dataProductType: "",
  valueProposition: "",
  refresh: {
    frequency: "",
    customFrequency: ""
  },
  version: "",
  publisher: "",
  license: "",
  lastUpdated: "",
  domain: [
    ""
  ],
  department: "",
  classification: {
    industry: [
      ""
    ],
    function: "",
    dataType: [
      ""
    ],
    reinventionPartner: ""
  }
};

export const DATA_PRODUCT_SCHEMA_INFO = {
    //Data elements
   dataElements:[
   {
    businessTerm: "",
    criticalDataElement: false,
    systemOfRecord:"",
    defaultValue:"",
    validValues:"",
    derived:false,
    description:"",
    }
    ],
      
    //DataQualityRules
     dataQualityRules: [
      {
        elementName: "",
        description: "",
        attributeType: "",
        pii: false,
        sourceSystem: "",
        dimension: "",
        rule: "",
      },
    ],

    //lineage
     lineage: [
      {
        sourceSystem: "",
        sourceSchema: "",
        sourceTable: "",
        sourceField: "",
        sourceFunctionalName: "",
        sourceMetricName: "",
        sourceDataType: "",
        sourcePrecision: "",
        sourceIsKey: false,
        sourceNotNull: false,
        transformationLogic: "",
        errorHandling: "",
        joinKey: "",
        transformationComments: "",
        targetSchema: "",
        targetTable: "",
        targetBusinessFieldName: "",
        targetTechnicalFieldName: "",
        targetDescription: "",
        targetTechnicalAlias: "",
        targetFormat: "",
        targetLength: "",
        targetDataType: "",
        targetPrecision: "",
        targetIsKey: false,
        targetNotNull: false,
        pii: false,
        piiHandling: "",
        securityComments: ""
      }
    ],
    //Metrics
    metrics: [
      {
        name: "",
        category: "",
        description: "",
        granularity: "",
        derivedFrom: "",
        computationLogic: "",
      },
    ],
  }

export const DATA_PRODUCT_AUDIENCE_INFO=
{
    consumers: "",
    usecases: [
      {
        title: "",
        description: "",
      },
    ],
}

export const DATA_PRODUCT_GOVERNANCE_INFO={
    dataProductOwnerEnterpriseId: "",
    dataOwnerEnterpriseId: "",
    dataStewardEnterpriseId: "",
  credentialed: "",
    sensitiveDataTypes: [],
    status: ""
}
