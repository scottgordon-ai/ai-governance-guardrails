locals {
  common_tags = {
    Workload       = var.workload_name
    ManagedBy      = "terraform"
    DataGovernance = "zero-pii-retention"
    SecurityTier   = "hardened-ai"
  }
}

resource "azurerm_cognitive_account" "openai" {
  name                          = "${var.workload_name}-aoai"
  location                      = var.location
  resource_group_name           = var.resource_group_name
  kind                          = "OpenAI"
  sku_name                      = "S0"
  custom_subdomain_name         = "${var.workload_name}-aoai"
  public_network_access_enabled = false
  local_auth_enabled            = false

  identity {
    type = "SystemAssigned"
  }

  tags = local.common_tags
}

resource "azurerm_private_endpoint" "openai" {
  name                = "${var.workload_name}-aoai-pe"
  location            = var.location
  resource_group_name = var.resource_group_name
  subnet_id           = var.private_endpoint_subnet_id
  tags                = local.common_tags

  private_service_connection {
    name                           = "${var.workload_name}-aoai-psc"
    private_connection_resource_id = azurerm_cognitive_account.openai.id
    subresource_names              = ["account"]
    is_manual_connection           = false
  }
}

resource "azurerm_role_assignment" "openai_user" {
  scope                = azurerm_cognitive_account.openai.id
  role_definition_name = "Cognitive Services OpenAI User"
  principal_id         = var.workload_principal_object_id
}
