import SwiftUI
@main
struct FairshareApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
    }
}

struct ContentView: View {
    let totalTokens = 15732111
    let members3 = 3
    let members5 = 5
    
    var body: some View {
        NavigationStack {
            VStack {
                Text("Fairshare Guide")
                    .font(.largeTitle)
                    .padding()
                
                NavigationLink(destination: ArticleView(members: members3, totalTokens: totalTokens)) {
                    Text("Article for 3 Members")
                        .font(.headline)
                        .padding()
                }
                
                NavigationLink(destination: ArticleView(members: members5, totalTokens: totalTokens)) {
                    Text("Article for 5 Members")
                        .font(.headline)
                        .padding()
                }
            }
        }
    }
}

struct ArticleView: View {
    let members: Int
    let totalTokens: Int
    
    var body: some View {
        VStack {
            Text("Article for \(members) Members")
                .font(.largeTitle)
                .padding()
            
            Text("Member Count: \(members)")
                .font(.headline)
                .padding()
            
            Text("Whole Tokens per Member: \(totalTokens / members)")
                .font(.headline)
                .padding()
            
            Text("Leftover Tokens: \(totalTokens % members)")
                .font(.headline)
                .padding()
        }
    }
}
