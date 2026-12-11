output "azure_openai_endpoint" {
  description = "Private Azure OpenAI endpoint URL (Entra ID auth only, public network disabled)."
  value       = azurerm_cognitive_account.openai.endpoint
}

output "private_endpoint_id" {
  description = "Azure Private Endpoint resource ID."
  value       = azurerm_private_endpoint.openai.id
}
