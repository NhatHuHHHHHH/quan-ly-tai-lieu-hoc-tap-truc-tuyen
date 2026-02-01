"use client"

import { useEffect, useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, FileText, HardDrive, PieChart, RefreshCw, TrendingUp } from "lucide-react"
import {
  PieChart as RechartsPieChart,
  Cell,
  ResponsiveContainer,
  Pie,
  Tooltip,
  Legend,
} from "recharts"

interface DocumentStats {
  fileType: string
  totalFiles: number
  totalSizeMB: number
}

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--destructive))', 'hsl(var(--muted-foreground))', 'hsl(var(--chart-1))']

export default function ResourcesPage() {
  const [documentStats, setDocumentStats] = useState<DocumentStats[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const response = await fetch("/api/protected/admin/stats", {
        method: "POST",
        credentials: "include",
      })

      if (response.ok) {
        const data = await response.json()
        setDocumentStats(data.documentStats)
      } else {
        setError("Không thể tải thống kê tài liệu")
      }
    } catch (err) {
      console.error("Error fetching document stats:", err)
      setError("Lỗi khi tải dữ liệu")
    } finally {
      setIsLoading(false)
    }
  }

  const totalFiles = documentStats.reduce((sum, stat) => sum + stat.totalFiles, 0)
  const totalSizeMB = documentStats.reduce((sum, stat) => sum + stat.totalSizeMB, 0)

  const chartData = documentStats.map((stat, index) => ({
    name: stat.fileType,
    value: stat.totalSizeMB,
    files: stat.totalFiles,
    fill: COLORS[index % COLORS.length]
  }))

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Đang tải thống kê tài nguyên...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 dark:text-red-400">{error}</p>
        <Button onClick={fetchStats} className="mt-4">
          <RefreshCw className="h-4 w-4 mr-2" />
          Thử lại
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Quản lý tài nguyên</h1>
          <p className="text-muted-foreground mt-2">
            Thống kê tài liệu và dung lượng lưu trữ theo loại file
          </p>
        </div>
        <Button onClick={fetchStats} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Làm mới
        </Button>
      </div>

      {/* Tổng quan */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tổng số file</CardTitle>
            <FileText className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalFiles}</div>
            <p className="text-xs text-muted-foreground">Tài liệu trong hệ thống</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-secondary">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tổng dung lượng</CardTitle>
            <HardDrive className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSizeMB.toFixed(2)} MB</div>
            <p className="text-xs text-muted-foreground">Dung lượng sử dụng</p>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-accent">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Loại file</CardTitle>
            <PieChart className="h-4 w-4 text-accent" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{documentStats.length}</div>
            <p className="text-xs text-muted-foreground">Định dạng khác nhau</p>
          </CardContent>
        </Card>
      </div>

      {/* Biểu đồ và chi tiết */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Biểu đồ tròn */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="h-5 w-5" />
              Phân bố dung lượng theo loại file
            </CardTitle>
            <CardDescription>
              Biểu đồ hiển thị tổng dung lượng của từng định dạng file
            </CardDescription>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string, props: any) => [
                      `${value.toFixed(2)} MB (${props.payload.files} files)`,
                      name
                    ]}
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                </RechartsPieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                Không có dữ liệu để hiển thị
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bảng chi tiết */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Chi tiết theo loại file
            </CardTitle>
            <CardDescription>
              Thống kê chi tiết số lượng và dung lượng của từng loại file
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {documentStats.map((stat, index) => (
                <div key={stat.fileType} className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <div>
                      <p className="font-medium text-foreground">{stat.fileType}</p>
                      <p className="text-sm text-muted-foreground">
                        {stat.totalFiles} file{stat.totalFiles !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="secondary" className="font-mono">
                      {stat.totalSizeMB.toFixed(2)} MB
                    </Badge>
                  </div>
                </div>
              ))}
              {documentStats.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Chưa có tài liệu nào trong hệ thống
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
