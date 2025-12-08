import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

// Skeleton para cards de métricas KPI
export const MetricsKPISkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
    {[...Array(5)].map((_, i) => (
      <Card key={i} className="border-l-4 border-l-muted">
        <CardHeader className="pb-2 pt-4 px-4">
          <Skeleton className="h-3 w-20" />
        </CardHeader>
        <CardContent className="px-4 pb-4">
          <Skeleton className="h-10 w-16 mb-2" />
          <Skeleton className="h-3 w-24" />
        </CardContent>
      </Card>
    ))}
  </div>
);

// Skeleton para gráfico
export const ChartSkeleton = () => (
  <Card>
    <CardHeader>
      <Skeleton className="h-5 w-48 mb-2" />
      <Skeleton className="h-4 w-64" />
    </CardHeader>
    <CardContent>
      <Skeleton className="h-[250px] w-full rounded-lg" />
    </CardContent>
  </Card>
);

// Skeleton para ranking de imóveis
export const RankingSkeleton = () => (
  <Card>
    <CardHeader>
      <Skeleton className="h-5 w-56 mb-2" />
      <Skeleton className="h-4 w-72" />
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
            <Skeleton className="h-5 w-5 rounded-full" />
            <div className="flex-1">
              <Skeleton className="h-4 w-40 mb-1" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

// Skeleton para lista de leads
export const LeadsListSkeleton = () => (
  <div className="space-y-3">
    {[...Array(4)].map((_, i) => (
      <Card key={i} className="p-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-48" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-8 w-8 rounded" />
            <Skeleton className="h-8 w-8 rounded" />
            <Skeleton className="h-8 w-8 rounded" />
          </div>
        </div>
      </Card>
    ))}
  </div>
);

// Skeleton para grid de imóveis
export const ImoveisGridSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {[...Array(4)].map((_, i) => (
      <Card key={i} className="overflow-hidden">
        <Skeleton className="h-48 w-full" />
        <CardContent className="p-4 space-y-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex gap-2">
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="h-6 w-24" />
        </CardContent>
      </Card>
    ))}
  </div>
);

// Skeleton para destaque de imóvel
export const FeaturedPropertySkeleton = () => (
  <Card>
    <CardHeader>
      <Skeleton className="h-6 w-48 mb-2" />
      <Skeleton className="h-4 w-64" />
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="border rounded-lg p-4 space-y-3">
            <Skeleton className="h-32 w-full rounded" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-8 w-full rounded" />
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

// Skeleton para página pública (profile loading)
export const PublicProfileSkeleton = () => (
  <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
    <div className="max-w-4xl mx-auto">
      {/* Banner skeleton */}
      <Skeleton className="w-full h-48 md:h-64" />
      
      {/* Profile photo skeleton */}
      <div className="flex justify-center -mt-16 mb-8">
        <Skeleton className="w-32 h-32 rounded-full border-4 border-white" />
      </div>
      
      {/* Content skeleton */}
      <div className="px-4 space-y-6">
        <div className="text-center space-y-2">
          <Skeleton className="h-8 w-48 mx-auto" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
        
        <div className="space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
        
        <Card className="p-6">
          <Skeleton className="h-6 w-40 mb-4" />
          <div className="space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </Card>
      </div>
    </div>
  </div>
);
