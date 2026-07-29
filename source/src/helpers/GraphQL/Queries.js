import { gql } from '@apollo/client';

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
