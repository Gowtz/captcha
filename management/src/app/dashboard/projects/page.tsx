'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Plus, Eye, Settings, Trash2, Copy, ExternalLink, Shield } from 'lucide-react'
import { formatDate, formatScore, getRiskLevel, getRiskColor } from '@/lib/utils'

// Mock data - replace with actual API calls
const mockProjects = [
  {
    id: '1',
    site_key: 'gk_site_a1b2c3d4e5f6',
    site_secret: 'gk_secret_x1y2z3a4b5c6d7e8f9',
    domain: 'example.com',
    project_name: 'E-commerce Site',
    created_at: '2024-01-15T10:00:00Z',
    is_active: true,
    stats: {
      total_verifications: 12543,
      avg_score: 0.78,
      success_rate: 0.92
    }
  },
  {
    id: '2',
    site_key: 'gk_site_b2c3d4e5f6g7',
    site_secret: 'gk_secret_y2z3a4b5c6d7e8f9g0',
    domain: 'blog.example.com',
    project_name: 'Blog Platform',
    created_at: '2024-01-20T14:30:00Z',
    is_active: true,
    stats: {
      total_verifications: 8721,
      avg_score: 0.65,
      success_rate: 0.88
    }
  }
]

export default function Projects() {
  const [projects, setProjects] = useState(mockProjects)
  const [loading, setLoading] = useState(true)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newProject, setNewProject] = useState({ domain: '', project_name: '' })

  useEffect(() => {
    // Simulate API loading
    const timer = setTimeout(() => setLoading(false), 1000)
    return () => clearTimeout(timer)
  }, [])

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Implement API call to create project
    console.log('Creating project:', newProject)
    setShowCreateForm(false)
    setNewProject({ domain: '', project_name: '' })
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    // TODO: Show toast notification
  }

  if (loading) {
    return (
      <div className="p-6 lg:pl-72">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:pl-72 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-600 mt-2">Manage your GateKeeper projects and API keys</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Project
        </Button>
      </div>

      {/* Create Project Form */}
      {showCreateForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Create New Project</CardTitle>
            <CardDescription>Add a new site to protect with GateKeeper</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateProject} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Domain</label>
                  <Input
                    type="text"
                    placeholder="example.com"
                    value={newProject.domain}
                    onChange={(e) => setNewProject({ ...newProject, domain: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Project Name</label>
                  <Input
                    type="text"
                    placeholder="My Website"
                    value={newProject.project_name}
                    onChange={(e) => setNewProject({ ...newProject, project_name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="submit">Create Project</Button>
                <Button type="button" variant="outline" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Projects List */}
      <div className="space-y-6">
        {projects.map((project) => (
          <Card key={project.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {project.project_name}
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      project.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {project.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </CardTitle>
                  <CardDescription>
                    {project.domain} • Created {formatDate(project.created_at)}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm">
                    <Eye className="mr-2 h-4 w-4" />
                    Analytics
                  </Button>
                  <Button variant="outline" size="sm">
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Button>
                  <Button variant="outline" size="sm">
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {project.stats.total_verifications.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total Verifications</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {formatScore(project.stats.avg_score)}
                  </div>
                  <div className="text-sm text-gray-600">Average Score</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-2xl font-bold text-gray-900">
                    {formatScore(project.stats.success_rate)}
                  </div>
                  <div className="text-sm text-gray-600">Success Rate</div>
                </div>
              </div>

              {/* API Keys */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Site Key</label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="text"
                      value={project.site_key}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(project.site_key)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Use this key in your client-side code
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Site Secret</label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="password"
                      value={project.site_secret}
                      readOnly
                      className="font-mono text-sm"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => copyToClipboard(project.site_secret)}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Use this secret for server-side verification
                  </p>
                </div>
              </div>

              {/* Implementation Guide */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Quick Implementation</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-mono bg-white px-2 py-1 rounded text-xs">
                      {`<script src="https://gatekeepercircle.com/gatekeeper.min.js"></script>`}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => copyToClipboard(`<script src="https://gatekeepercircle.com/gatekeeper.min.js"></script>`)}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-blue-700">
                    Add this script to your HTML, then use <code className="bg-white px-1 rounded">gateKeeper.execute()</code> to generate tokens.
                  </p>
                  <Button variant="ghost" size="sm" className="text-blue-600 p-0">
                    <ExternalLink className="mr-1 h-3 w-3" />
                    View documentation
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {projects.length === 0 && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <Shield className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No projects yet</h3>
            <p className="text-gray-600 mb-4">
              Create your first project to start protecting your website with GateKeeper
            </p>
            <Button onClick={() => setShowCreateForm(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Project
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
