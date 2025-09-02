-- GateKeeper Service Database Schema

-- Create extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Sites table - stores site configurations and API keys
CREATE TABLE IF NOT EXISTS sites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_key VARCHAR(100) UNIQUE NOT NULL,
    site_secret VARCHAR(100) UNIQUE NOT NULL,
    domain VARCHAR(255) NOT NULL,
    project_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true
);

-- Site evaluation configurations table
CREATE TABLE IF NOT EXISTS site_evaluation_configs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_key VARCHAR(100) NOT NULL,
    rules JSONB NOT NULL,
    default_action VARCHAR(20) NOT NULL DEFAULT 'CHALLENGE' CHECK (default_action IN ('ALLOW', 'DENY', 'CHALLENGE')),
    require_all_rules BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    FOREIGN KEY (site_key) REFERENCES sites(site_key) ON DELETE CASCADE
);

-- Verifications table - stores verification attempts and results
CREATE TABLE IF NOT EXISTS verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    site_key VARCHAR(100) NOT NULL,
    token TEXT NOT NULL,
    evaluation_result JSONB NOT NULL,
    action VARCHAR(50) NOT NULL,
    domain VARCHAR(255) NOT NULL,
    url TEXT,
    behavior_data JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_verified BOOLEAN DEFAULT false,
    FOREIGN KEY (site_key) REFERENCES sites(site_key) ON DELETE CASCADE
);

-- API Keys table - for management API access
CREATE TABLE IF NOT EXISTS api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    key_name VARCHAR(100) NOT NULL,
    api_key VARCHAR(100) UNIQUE NOT NULL,
    permissions TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sites_site_key ON sites(site_key);
CREATE INDEX IF NOT EXISTS idx_sites_site_secret ON sites(site_secret);
CREATE INDEX IF NOT EXISTS idx_sites_domain ON sites(domain);
CREATE INDEX IF NOT EXISTS idx_sites_is_active ON sites(is_active);

CREATE INDEX IF NOT EXISTS idx_verifications_site_key ON verifications(site_key);
CREATE INDEX IF NOT EXISTS idx_verifications_created_at ON verifications(created_at);
CREATE INDEX IF NOT EXISTS idx_verifications_expires_at ON verifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_site_evaluation_configs_site_key ON site_evaluation_configs(site_key);
CREATE INDEX IF NOT EXISTS idx_verifications_is_verified ON verifications(is_verified);

CREATE INDEX IF NOT EXISTS idx_api_keys_api_key ON api_keys(api_key);
CREATE INDEX IF NOT EXISTS idx_api_keys_is_active ON api_keys(is_active);

-- Insert default API key for development
INSERT INTO api_keys (key_name, api_key, permissions, is_active) 
VALUES (
    'Default Development Key',
    'gk_dev_api_key_12345',
    ARRAY['read', 'write', 'admin'],
    true
) ON CONFLICT (api_key) DO NOTHING;

-- Insert demo site for testing
INSERT INTO sites (site_key, site_secret, domain, project_name, is_active)
VALUES (
    'demo-site-key-12345',
    'demo-site-secret-67890',
    'localhost',
    'Demo Project',
    true
) ON CONFLICT (site_key) DO NOTHING;

-- Insert default evaluation configuration for demo site
INSERT INTO site_evaluation_configs (site_key, rules, default_action, require_all_rules)
VALUES (
    'demo-site-key-12345',
    '[
        {
            "name": "Mouse Movement Check",
            "enabled": true,
            "weight": 0.3,
            "action": "CHALLENGE",
            "conditions": [
                {
                    "field": "mouse_move_count",
                    "operator": "gte",
                    "value": 5,
                    "description": "At least 5 mouse movements"
                },
                {
                    "field": "mouse_avg_speed",
                    "operator": "gte",
                    "value": 1,
                    "description": "Average mouse speed at least 1 pixel/second"
                }
            ]
        },
        {
            "name": "Interaction Duration Check",
            "enabled": true,
            "weight": 0.2,
            "action": "CHALLENGE",
            "conditions": [
                {
                    "field": "interaction_duration_sec",
                    "operator": "gte",
                    "value": 2,
                    "description": "Interaction duration at least 2 seconds"
                },
                {
                    "field": "interaction_duration_sec",
                    "operator": "lte",
                    "value": 300,
                    "description": "Interaction duration not more than 5 minutes"
                }
            ]
        },
        {
            "name": "Suspicious Behavior Detection",
            "enabled": true,
            "weight": 0.2,
            "action": "DENY",
            "conditions": [
                {
                    "field": "mouse_move_count",
                    "operator": "eq",
                    "value": 0,
                    "description": "No mouse movements detected"
                },
                {
                    "field": "interaction_duration_sec",
                    "operator": "lt",
                    "value": 1,
                    "description": "Interaction too short (less than 1 second)"
                }
            ]
        }
    ]',
    'CHALLENGE',
    false
) ON CONFLICT (site_key) DO NOTHING;

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to automatically update updated_at on sites table
CREATE TRIGGER update_sites_updated_at 
    BEFORE UPDATE ON sites 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired verifications (run this periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_verifications()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM verifications WHERE expires_at < NOW();
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE 'plpgsql';

-- Create a view for verification statistics
CREATE OR REPLACE VIEW verification_stats AS
SELECT 
    v.site_key,
    s.project_name,
    s.domain,
    COUNT(*) as total_verifications,
    COUNT(CASE WHEN v.is_verified THEN 1 END) as successful_verifications,
    COUNT(CASE WHEN v.evaluation_result->>'action' = 'ALLOW' THEN 1 END) as allowed_count,
    COUNT(CASE WHEN v.evaluation_result->>'action' = 'DENY' THEN 1 END) as denied_count,
    COUNT(CASE WHEN v.evaluation_result->>'action' = 'CHALLENGE' THEN 1 END) as challenged_count,
    DATE_TRUNC('day', v.created_at) as date
FROM verifications v
JOIN sites s ON v.site_key = s.site_key
WHERE v.created_at >= NOW() - INTERVAL '30 days'
GROUP BY v.site_key, s.project_name, s.domain, DATE_TRUNC('day', v.created_at)
ORDER BY date DESC;
