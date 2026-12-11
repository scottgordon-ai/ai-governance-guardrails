data "aws_caller_identity" "current" {}

locals {
  common_tags = {
    Workload       = var.workload_name
    Environment    = var.environment
    ManagedBy      = "terraform"
    DataGovernance = "zero-pii-retention"
    SecurityTier   = "hardened-ai"
  }
}

resource "aws_kms_key" "ai_governance" {
  description             = "CMK encrypting AI audit logs and metadata for ${var.workload_name}"
  deletion_window_in_days = 30
  enable_key_rotation     = true
  tags                    = local.common_tags
}

resource "aws_kms_alias" "ai_governance" {
  name          = "alias/${var.workload_name}-${var.environment}-ai-gov"
  target_key_id = aws_kms_key.ai_governance.key_id
}

resource "aws_cloudwatch_log_group" "bedrock_audit" {
  name              = "/aws/bedrock/${var.workload_name}-${var.environment}/audit"
  retention_in_days = var.log_retention_days
  kms_key_id        = aws_kms_key.ai_governance.arn
  tags              = local.common_tags
}

data "aws_iam_policy_document" "workload_assume_role" {
  statement {
    sid     = "AllowTrustedWorkloadAssumeRole"
    effect  = "Allow"
    actions = ["sts:AssumeRole"]

    principals {
      type        = "AWS"
      identifiers = [var.trusted_principal_arn]
    }
  }
}

resource "aws_iam_role" "bedrock_workload" {
  name               = "${var.workload_name}-${var.environment}-bedrock-role"
  assume_role_policy = data.aws_iam_policy_document.workload_assume_role.json
  tags               = local.common_tags
}

data "aws_iam_policy_document" "bedrock_least_privilege" {
  statement {
    sid    = "InvokeApprovedBedrockModelsViaVpceOnly"
    effect = "Allow"

    actions = [
      "bedrock:InvokeModel",
      "bedrock:InvokeModelWithResponseStream",
    ]

    resources = var.allowed_model_arns

    condition {
      test     = "StringEquals"
      variable = "aws:SourceVpce"
      values   = [var.bedrock_vpce_id]
    }
  }

  statement {
    sid    = "UseGovernanceKmsKeyViaBedrockAndLogs"
    effect = "Allow"

    actions = [
      "kms:Decrypt",
      "kms:Encrypt",
      "kms:GenerateDataKey",
    ]

    resources = [aws_kms_key.ai_governance.arn]

    condition {
      test     = "StringEquals"
      variable = "kms:ViaService"
      values = [
        "bedrock.${var.aws_region}.amazonaws.com",
        "logs.${var.aws_region}.amazonaws.com",
      ]
    }
  }
}

resource "aws_iam_role_policy" "bedrock_least_privilege" {
  name   = "${var.workload_name}-${var.environment}-bedrock-least-privilege"
  role   = aws_iam_role.bedrock_workload.id
  policy = data.aws_iam_policy_document.bedrock_least_privilege.json
}
