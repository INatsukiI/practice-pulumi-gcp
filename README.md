## 動作確認

認証

```
gcloud auth application-default login
```

GCP のプロジェクトを設定(`Pulumi.dev.yaml`というファイルが作成される)

```
gcloud config set project `projectId`
```

デプロイ

```
pulumi up
```

リソース削除

```
pulumi destroy
```
